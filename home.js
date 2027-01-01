(async () => {
  const list = await api('/api/batches');
  stat('total', list.length);
  stat('done', list.filter((b) => b.stages === 5).length);
  stat('alerts', list.reduce((n, b) => n + b.alerts, 0));
  stat('tampered', list.filter((b) => !b.intact).length);
})();