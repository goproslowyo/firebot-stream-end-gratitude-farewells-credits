import type { NetworkInterfaceInfo } from "node:os";
import { detectLanIp } from "./lan-ip";

function v4(address: string, netmask = "255.255.255.0", internal = false): NetworkInterfaceInfo {
  return { address, netmask, family: "IPv4", mac: "00:00:00:00:00:00", internal, cidr: null };
}

describe("detectLanIp", () => {
  it("picks the physical adapter over VPN tunnels and VM bridges (a typical macOS layout)", () => {
    expect(
      detectLanIp({
        lo0: [v4("127.0.0.1", "255.0.0.0", true)],
        utun6: [v4("100.100.1.2", "255.255.255.255")],
        bridge100: [v4("192.168.64.1", "255.255.254.0")],
        bridge101: [v4("192.168.65.1")],
        utun8: [v4("10.8.0.2", "255.255.255.255")],
        en0: [v4("192.168.1.20")],
      }),
    ).toBe("192.168.1.20");
  });

  it("picks Ethernet/Wi-Fi over Hyper-V, WSL and VirtualBox adapters on Windows", () => {
    expect(
      detectLanIp({
        "vEthernet (WSL)": [v4("172.29.80.1", "255.255.240.0")],
        "VirtualBox Host-Only Network": [v4("192.168.56.1")],
        "Wi-Fi": [v4("192.168.1.50")],
        "Loopback Pseudo-Interface 1": [v4("127.0.0.1", "255.0.0.0", true)],
      }),
    ).toBe("192.168.1.50");
  });

  it("picks the wired adapter over Docker bridges on Linux", () => {
    expect(
      detectLanIp({
        docker0: [v4("172.17.0.1", "255.255.0.0")],
        "br-3f2a": [v4("172.18.0.1", "255.255.0.0")],
        enp3s0: [v4("10.0.0.23")],
      }),
    ).toBe("10.0.0.23");
  });

  it("prefers a 10.x Wi-Fi over Windows Mobile Hotspot / Internet Connection Sharing", () => {
    expect(
      detectLanIp({
        "Local Area Connection* 10": [v4("192.168.137.1")],
        "Wi-Fi": [v4("10.0.0.23")],
      }),
    ).toBe("10.0.0.23");
  });

  it("prefers the real adapter over an OpenVPN TAP adapter with Windows' default name", () => {
    expect(
      detectLanIp({
        "Ethernet 2": [v4("10.8.0.6", "255.255.255.252")],
        "Wi-Fi": [v4("10.0.0.23")],
      }),
    ).toBe("10.0.0.23");
  });

  it("ignores IPv6, loopback and self-assigned (169.254) addresses", () => {
    expect(
      detectLanIp({
        en0: [
          { ...v4("fe80::1"), family: "IPv6", scopeid: 4 } as NetworkInterfaceInfo,
          v4("169.254.10.20", "255.255.0.0"),
        ],
        lo0: [v4("127.0.0.1", "255.0.0.0", true)],
      }),
    ).toBeUndefined();
  });

  it("falls back to a tunnel address only when nothing better exists", () => {
    expect(detectLanIp({ utun6: [v4("100.100.1.2", "255.255.255.255")] })).toBe("100.100.1.2");
  });

  it("reads the machine's real interfaces without throwing", () => {
    const detected = detectLanIp();
    expect(detected === undefined || /^\d+\.\d+\.\d+\.\d+$/.test(detected)).toBe(true);
  });
});
