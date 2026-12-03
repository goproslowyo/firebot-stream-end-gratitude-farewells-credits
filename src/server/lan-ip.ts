import { type NetworkInterfaceInfo, networkInterfaces } from "node:os";

type Interfaces = NodeJS.Dict<NetworkInterfaceInfo[]>;

/** Adapters that are not the machine's real LAN link: VPN tunnels, VM/container bridges, etc. */
const VIRTUAL_ADAPTER =
  /^(lo|utun|tun|tap|bridge|br-|docker|veth|vmnet|vboxnet|virbr|awdl|llw|anpi|zt|wg|ppp|gif|stf)|vethernet|virtual|vmware|hyper-v|wsl|loopback|tailscale|zerotier|bluetooth|vpn/i;

/**
 * Windows' hidden virtual adapters (Wi-Fi Direct, Mobile Hotspot) are named `Local Area Connection* N`;
 * the `*` is never in a physical adapter's name.
 */
const WINDOWS_VIRTUAL_ADAPTER = /\*/;

/** Names operating systems give physical Ethernet / Wi-Fi adapters. */
const PHYSICAL_ADAPTER = /^(en|eth|wl)[a-z]*\d|^ethernet|^wi-?fi/i;

function score(name: string, info: NetworkInterfaceInfo): number {
  const [a, b] = info.address.split(".").map(Number);
  let points = 0;
  if (a === 192 && b === 168) {
    points += 30; // the usual home-router range
  } else if (a === 10 || (a === 172 && b >= 16 && b <= 31)) {
    points += 20; // other private ranges
  } else if (a === 100 && b >= 64 && b <= 127) {
    points -= 20; // carrier-grade NAT range, in practice a mesh VPN such as Tailscale
  }
  if (a === 192 && b === 168 && info.address.split(".")[2] === "137") {
    points -= 30; // Windows Mobile Hotspot / Internet Connection Sharing hands itself 192.168.137.1
  }
  if (VIRTUAL_ADAPTER.test(name) || WINDOWS_VIRTUAL_ADAPTER.test(name)) {
    points -= 50;
  }
  if (PHYSICAL_ADAPTER.test(name)) {
    points += 10;
  }
  if (info.netmask === "255.255.255.255" || info.netmask === "255.255.255.252") {
    points -= 30; // point-to-point link (a VPN tunnel such as OpenVPN's net30), not a LAN
  }
  return points;
}

/**
 * Best guess at the IPv4 address other machines on the local network use to reach this one — what
 * OBS on a second PC needs to load the credits. Prefers a physical adapter on a private range over
 * VPN tunnels and VM/container bridges. `undefined` when the machine has no usable address.
 */
export function detectLanIp(interfaces: Interfaces = networkInterfaces()): string | undefined {
  let best: { address: string; points: number } | undefined;
  for (const [name, addresses] of Object.entries(interfaces)) {
    for (const info of addresses ?? []) {
      const isIpv4 = info.family === "IPv4" || (info.family as unknown) === 4;
      if (!isIpv4 || info.internal || info.address.startsWith("169.254.")) {
        continue;
      }
      const points = score(name, info);
      if (!best || points > best.points) {
        best = { address: info.address, points };
      }
    }
  }
  return best?.address;
}
