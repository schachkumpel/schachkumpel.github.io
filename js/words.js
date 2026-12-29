// What only the website says; everything else is in i18n.js
export const W = {
  en: {
    title: 'Your Chess.com games', name: 'Chess.com username', get: 'Show games', busy: 'Loading games …', who: 'Type in a Chess.com username first.',
    hint: 'No password needed. Chess.com lists finished games publicly.', missing: n => `Chess.com has no player called “${n}”.`, none: 'No finished games found.',
    fail: 'Chess.com did not answer. Try again in a moment, or paste the game below.', stale: 'Chess.com did not answer. These are the games from last time.',
    of: n => `Games of ${n}`, change: 'Change name', more: 'Show more', older: 'Load older games', late: 'New games can take a while to appear.',
    wdl: ['W', 'D', 'L'], ends: ['Won', 'Draw', 'Lost'], kinds: { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Daily' },
    all: 'Analyze all games', allMore: 'Analyze more games', many: 'How many games?', every: 'All', stop: 'Stop', go: (i, n) => `Game ${i} of ${n}`, left: m => m < 1 ? 'Less than a minute left' : `About ${m} min left`, count: 'Working out the time …', fetch: 'Loading games …', hold: 'Keep this page open. You can use the rest of the site meanwhile.',
    done: n => n === 1 ? '1 game analyzed' : `${n} games analyzed`, foe: 'Opponents', won: n => `${n} won`, drawn: n => `${n} drawn`, lost: n => `${n} lost`, trend: 'Game by game', hint3: 'Pick a dot to see the game.', newest: n => `The last ${n} games.`, smooth: n => `The line is the average over ${n} games.`, colAcc: 'Accuracy', colRate: 'Rating',
    more3: 'Move types, phases and openings', typesPer: 'Move types per game', phases: 'Accuracy by phase', openings: 'Openings', times: n => n === 1 ? '1 game' : `${n} games`,
    broke: 'The engine stopped. Try again, it goes on from here.', gone: 'This game could not be loaded.', quick: 'Quick analysis.', deeper: 'Analyze this game thoroughly',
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
    all: 'Alle Partien analysieren', allMore: 'Weitere Partien analysieren', many: 'Wie viele Partien?', every: 'Alle', stop: 'Anhalten', go: (i, n) => `Partie ${i} von ${n}`, left: m => m < 1 ? 'Noch unter einer Minute' : `Noch etwa ${m} min`, count: 'Restzeit wird berechnet …', fetch: 'Partien werden geladen …', hold: 'Lass diese Seite offen. Den Rest der Website kannst du so lange weiter benutzen.',
    done: n => n === 1 ? '1 Partie analysiert' : `${n} Partien analysiert`, foe: 'Gegner', won: n => `${n} gewonnen`, drawn: n => `${n} remis`, lost: n => `${n} verloren`, trend: 'Partie für Partie', hint3: 'Punkt wählen, um die Partie zu sehen.', newest: n => `Die letzten ${n} Partien.`, smooth: n => `Die Linie ist der Durchschnitt über ${n} Partien.`, colAcc: 'Genauigkeit', colRate: 'Wertung',
    more3: 'Zugarten, Phasen und Eröffnungen', typesPer: 'Zugarten pro Partie', phases: 'Genauigkeit nach Phase', openings: 'Eröffnungen', times: n => n === 1 ? '1 Partie' : `${n} Partien`,
    broke: 'Die Engine hat angehalten. Versuch es noch einmal, es geht hier weiter.', gone: 'Diese Partie konnte nicht geladen werden.', quick: 'Schnelle Analyse.', deeper: 'Diese Partie gründlich analysieren',
    keep: 'Behalte es auf dem Handy', ios: 'Öffne in Safari das Teilen-Menü (auf neueren iPhones hinter •••) und wähle „Zum Home-Bildschirm“. Starte am besten gleich von dort: Safari kann Fortschritt im Browser nach sieben Tagen ohne Besuch löschen.',
    android: 'Leg es auf den Startbildschirm und öffne es wie eine App.', add: 'Zum Startbildschirm', close: 'Schließen',
    privacy: 'Datenschutz', about: [
      'Einstellungen, analysierte Partien, die Partie gegen den Bot und dein Puzzle-Fortschritt werden nur in diesem Browser gespeichert. Es gibt keine Konten, keine Werbung und kein Tracking. Wenn du die Browserdaten löschst, sind sie weg.',
      'Wenn du einen Benutzernamen eingibst, fragt dein Browser bei Chess.com die öffentlichen Partien dieser Person ab. Dabei sieht Chess.com deine IP-Adresse.',
      'Die Website liegt bei GitHub Pages. GitHub sieht beim Öffnen deine IP-Adresse.',
      'Das ist ein privates Hobbyprojekt. Es steht in keiner Verbindung zu Chess.com.'],
  },
};
