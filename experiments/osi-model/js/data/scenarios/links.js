/** Addresses and link layers the scenarios share. */
JB.module('pg.osiModel.parts.ScenariosLinks', () => {
  const CLIENT = { ip: '192.0.2.10', mac: '02:00:00:0a:00:0a', gatewayMac: '02:00:00:0a:00:01' };
  const ETH = (fields) => ({
    name: 'Ethernet II', header: 14, trailer: 4,
    fields: fields || [['Destination MAC', CLIENT.gatewayMac + ' (gateway)'], ['Source MAC', CLIENT.mac], ['EtherType', '0x0800 (IPv4)'], ['FCS', 'CRC-32 · 4 B trailer'], ['Frame', '{total} B']],
    note: 'The destination MAC is the next hop (your router), not the server. MAC addresses are rewritten at every hop; IP addresses are not.',
  });
  const PHY = {
    name: 'Preamble + SFD', header: 8, wire: true,
    fields: [['Preamble', '7 × 10101010'], ['Start frame delimiter', '10101011'], ['Medium', 'Single-mode fiber (DWDM)'], ['Line code', '64b/66b at 10 Gb/s']],
    note: 'Layer 1 adds no addresses. The alternating preamble lets the receiver lock its clock; the SFD marks where the frame begins.',
  };

  return { CLIENT, ETH, PHY };
});
