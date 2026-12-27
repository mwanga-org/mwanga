export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startPaymentWatcher } = await import("./lib/watcher");
  startPaymentWatcher();
}
