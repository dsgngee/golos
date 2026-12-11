// Baut den Sprechtrainer v2 und veröffentlicht dist/ im Ordner v2/ des Branches gh-pages.
// Der alte Prototyp im Wurzelverzeichnis bleibt unangetastet (add: true).
// Aufruf: npm run deploy
import { execSync } from 'node:child_process';
import ghpages from 'gh-pages';

execSync('npm run build', { stdio: 'inherit' });

await ghpages.publish('dist', {
  dest: 'v2',
  add: true,
  dotfiles: true,
  message: 'deploy: Sprechtrainer v2 auf GitHub Pages\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>',
});

console.log('Veröffentlicht: https://dsgngee.github.io/golos/v2/');
