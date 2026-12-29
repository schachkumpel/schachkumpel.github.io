// What only the website says; everything else is in i18n.js
export const W = {
  en: {
    title: 'Your Chess.com games', name: 'Chess.com username', get: 'Show games', busy: 'Loading games …', who: 'Type in a Chess.com username first.',
    hint: 'No password needed. Chess.com lists finished games publicly.', missing: n => `Chess.com has no player called “${n}”.`, none: 'No finished games found.',
    fail: 'Chess.com did not answer. Try again in a moment, or paste the game below.', stale: 'Chess.com did not answer. These are the games from last time.',
    of: n => `Games of ${n}`, change: 'Change name', more: 'Show more', older: 'Load older games', late: 'New games can take a while to appear.',
    wdl: ['W', 'D', 'L'], ends: ['Won', 'Draw', 'Lost'], kinds: { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Daily' },
    all: 'Analyze all games', many: 'How many games?', every: 'All', begin: 'Start', stop: 'Stop', go: (i, n, left) => `Game ${i} of ${n}${left ? `, ${left}` : ''}`, left: m => m < 1 ? 'less than a minute left' : `about ${m} min left`, fetch: 'Loading games …', open: 'You can use the rest of the site in the meantime. Keep this page open; if you stop, it goes on from there next time.',
    done: n => n === 1 ? '1 game analyzed' : `${n} games analyzed`, acc: 'Accuracy', foe: 'Opponents', rate: 'Game rating', tally: (w, d, l) => `${w} won, ${d} drawn, ${l} lost`, per: 'Details per game', phases: 'Accuracy by phase', openings: 'Your openings', times: n => n === 1 ? '1 game' : `${n} games`, points: 'Score',
    broke: 'The engine stopped. Try again, it goes on from here.', quick: 'Quick analysis.', deeper: 'Analyze this game thoroughly',
    keep: 'Keep it on your phone', ios: 'In Safari, open the Share menu (on newer iPhones behind •••) and choose “Add to Home Screen”. Start from that icon before you play: Safari can delete progress in the browser after seven days without a visit.',
    android: 'Put it on your Home Screen and open it like an app.', add: 'Add to Home Screen', close: 'Close',
    privacy: 'Privacy', about: [
      'Your settings, analyzed games, bot game and puzzle progress are stored only in this browser. There are no accounts, ads or trackers. If you clear your browser data, they are gone.',
      'When you enter a username, your browser asks Chess.com for that player’s public games. Chess.com sees your IP address when it does.',
      'The website is hosted on GitHub Pages. GitHub sees your IP address when you open it.',
      'This is a private hobby project. It is not connected with Chess.com.'],
  },
  de: {
    title: 'Deine Partien von Chess.com', name: 'Benutzername bei Chess.com', get: 'Partien zeigen', busy: 'Partien werden geladen …', who: 'Gib zuerst einen Benutzernamen von Chess.com ein.',
    hint: 'Kein Passwort nötig. Beendete Partien sind bei Chess.com öffentlich.', missing: n => `Bei Chess.com gibt es niemanden mit dem Namen „${n}“.`, none: 'Keine beendeten Partien gefunden.',
    fail: 'Chess.com antwortet nicht. Versuch es gleich noch einmal oder füge die Partie unten ein.', stale: 'Chess.com antwortet nicht. Das sind die Partien vom letzten Mal.',
    of: n => `Partien von ${n}`, change: 'Name ändern', more: 'Mehr zeigen', older: 'Ältere Partien laden', late: 'Neue Partien erscheinen manchmal erst nach einer Weile.',
    wdl: ['S', 'R', 'N'], ends: ['Gewonnen', 'Remis', 'Verloren'], kinds: { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Schnellschach', daily: 'Fernschach' },
    all: 'Alle Partien analysieren', many: 'Wie viele Partien?', every: 'Alle', begin: 'Starten', stop: 'Anhalten', go: (i, n, left) => `Partie ${i} von ${n}${left ? `, ${left}` : ''}`, left: m => m < 1 ? 'noch unter einer Minute' : `noch etwa ${m} min`, fetch: 'Partien werden geladen …', open: 'Den Rest der Website kannst du so lange weiter benutzen. Lass die Seite offen; wenn du anhältst, geht es beim nächsten Mal dort weiter.',
    done: n => n === 1 ? '1 Partie analysiert' : `${n} Partien analysiert`, acc: 'Genauigkeit', foe: 'Gegner', rate: 'Partiewertung', tally: (w, d, l) => `${w} gewonnen, ${d} remis, ${l} verloren`, per: 'Details pro Partie', phases: 'Genauigkeit nach Phase', openings: 'Deine Eröffnungen', times: n => n === 1 ? '1 Partie' : `${n} Partien`, points: 'Punkte',
    broke: 'Die Engine hat angehalten. Versuch es noch einmal, es geht hier weiter.', quick: 'Schnelle Analyse.', deeper: 'Diese Partie gründlich analysieren',
    keep: 'Behalte es auf dem Handy', ios: 'Öffne in Safari das Teilen-Menü (auf neueren iPhones hinter •••) und wähle „Zum Home-Bildschirm“. Starte am besten gleich von dort: Safari kann Fortschritt im Browser nach sieben Tagen ohne Besuch löschen.',
    android: 'Leg es auf den Startbildschirm und öffne es wie eine App.', add: 'Zum Startbildschirm', close: 'Schließen',
    privacy: 'Datenschutz', about: [
      'Einstellungen, analysierte Partien, die Partie gegen den Bot und dein Puzzle-Fortschritt werden nur in diesem Browser gespeichert. Es gibt keine Konten, keine Werbung und kein Tracking. Wenn du die Browserdaten löschst, sind sie weg.',
      'Wenn du einen Benutzernamen eingibst, fragt dein Browser bei Chess.com die öffentlichen Partien dieser Person ab. Dabei sieht Chess.com deine IP-Adresse.',
      'Die Website liegt bei GitHub Pages. GitHub sieht beim Öffnen deine IP-Adresse.',
      'Das ist ein privates Hobbyprojekt. Es steht in keiner Verbindung zu Chess.com.'],
  },
};
