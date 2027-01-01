// Shared by the launcher and the same-origin Pages player.
function glassDevice(n = navigator) {
  return n.maxTouchPoints > 0 && (/Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) ||
    (n.platform === 'MacIntel' && n.maxTouchPoints > 1) || n.userAgentData?.mobile === true);
}
