// Exécuté avant le premier affichage. L'espace connecté montre un squelette et demande ses données sans attendre React.
var route = location.hash.replace(/^#\/?/, '').split('/')[0];
if (/^#\/./.test(location.hash) && route !== 'landing') {
  document.documentElement.classList.add('app');
  if (route !== 'login' && route !== 'register') {
    window.early = { '/state': fetch('/api/state'), '/catalog': fetch('/api/catalog') };
    window.early['/state'].catch(function () {});
    window.early['/catalog'].catch(function () {});
  }
}
