// 正式验签/可信查单通道 · 隔离桩（B 裁定：与模拟查单分开）
// 本地测试模式一律禁用。正式接入时在此实现：核商户签名/订单号/金额/币种/成功态，
// 核实通过后同样只允许服务端调 server.mjs 内 grantOnce(orderId)。
export async function verifyFormalPayNotify() {
  throw new Error('formal_channel_not_available：本地测试模式禁用正式验签通道（设计使然，非故障）');
}
