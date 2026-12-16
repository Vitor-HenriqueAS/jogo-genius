// Aplica o tema salvo antes da primeira pintura, para a tela não piscar.
// Fica num arquivo (e não inline) para a política de segurança (CSP) bloquear qualquer script inline.
(function () {
	var saved = null;
	try { saved = localStorage.getItem('genius:theme'); } catch (e) { /* armazenamento bloqueado */ }
	var dark = saved === 'dark' || (saved !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
	document.documentElement.className = dark ? 'dark_theme' : 'light_theme';
})();
