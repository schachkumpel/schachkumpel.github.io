// All wording, in English and German.
import { name as squareName } from './chess.js';

const GERMAN_PIECE = { N: 'S', B: 'L', R: 'T', Q: 'D', K: 'K' };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// The play tab. strength: measured on the scale of this page's game rating, see test/bots.mjs
const STRENGTH = { pip: 300, kalle: 900, wuzi: 500, bruno: 1100, mira: 1600, kauz: 2000, fish: 3200 };
const BT = {
  en: {
    head: 'Play against a bot', sub: 'Pick an opponent. Afterwards you can analyze the game.', youPlay: 'You play', colors: { white: 'White', random: 'Random', black: 'Black' },
    running: (n, m) => `Go on against ${n} (move ${m})`, you: 'You', thinking: 'is thinking …', strength: STRENGTH, about: n => `about ${n}`, boardLabel: n => `Game against ${n}`, event: n => `Game against ${n}`,
    undo: 'Take back', hint: 'Hint', flip: 'Turn', resign: 'Resign', sure: 'Sure?', bots: 'Bots',
    won: 'You won!', lost: n => `${n} won`, analyze: 'Analyze this game', again: 'Play again', other: 'Another bot',
    why: { mate: 'Checkmate.', resign: 'You resigned.', stalemate: 'Stalemate: no legal move, but no check either.', repetition: 'The same position came up three times.', material: 'Neither side has enough pieces left to mate.', fifty: '50 moves without a capture or a pawn move.' },
    names: { wuzi: 'Wuzi', pip: 'Pip', kalle: 'Kalle', bruno: 'Bruno', mira: 'Mira', kauz: 'Dr. Kauz', fish: 'The Fish' },
    lines: { wuzi: 'Convinced she can’t lose, and tells you so in German. Every fifth move goes badly wrong.', pip: 'Learned the rules yesterday.', kalle: 'Takes everything he can reach.', bruno: 'Attacks first, thinks later.', mira: 'Calm, tidy and hard to fool.', kauz: 'Has read every opening book. Twice.', fish: 'Stockfish at full strength. Hardly anyone beats it.' },
  },
  de: {
    head: 'Spiel gegen einen Bot', sub: 'Such dir einen Gegner aus. Danach kannst du die Partie analysieren.', youPlay: 'Du spielst', colors: { white: 'Weiß', random: 'Zufall', black: 'Schwarz' },
    running: (n, m) => `Weiter gegen ${n} (Zug ${m})`, you: 'Du', thinking: 'überlegt …', strength: STRENGTH, about: n => `etwa ${n}`, boardLabel: n => `Partie gegen ${n}`, event: n => `Partie gegen ${n}`,
    undo: 'Zug zurück', hint: 'Tipp', flip: 'Drehen', resign: 'Aufgeben', sure: 'Sicher?', bots: 'Bots',
    won: 'Du hast gewonnen!', lost: n => `${n} hat gewonnen`, analyze: 'Diese Partie analysieren', again: 'Nochmal spielen', other: 'Anderer Bot',
    why: { mate: 'Schachmatt.', resign: 'Du hast aufgegeben.', stalemate: 'Patt: kein legaler Zug, aber auch kein Schach.', repetition: 'Dieselbe Stellung kam dreimal vor.', material: 'Keine Seite hat genug Figuren zum Mattsetzen.', fifty: '50 Züge ohne Schlagen und ohne Bauernzug.' },
    names: { wuzi: 'Wuzi', pip: 'Pip', kalle: 'Kalle', bruno: 'Bruno', mira: 'Mira', kauz: 'Dr. Kauz', fish: 'Der Fisch' },
    lines: { wuzi: 'Überzeugt, dass sie nicht verlieren kann. Jeder fünfte Zug geht gründlich schief.', pip: 'Hat gestern die Regeln gelernt.', kalle: 'Schlägt alles, was er erreicht.', bruno: 'Greift erst an und denkt später.', mira: 'Ruhig, ordentlich und schwer zu täuschen.', kauz: 'Hat jedes Eröffnungsbuch gelesen. Zweimal.', fish: 'Stockfish mit voller Kraft. Dagegen gewinnt kaum jemand.' },
  },
};

// The puzzle tab. motifs: name and one sentence that explains it
const PZ = {
  en: {
    introHead: 'Find your puzzle level', introText: 'Solve 10 puzzles. They get harder when you solve one and easier when you don’t. After that, every puzzle is matched to your rating.',
    introNote: 'Only your first try counts. There is no clock and there are no hints in the test.', begin: 'Start the test', toTraining: 'Back to training', loading: 'Loading puzzles',
    count: (a, b) => `Puzzle ${a} of ${b}`, puzzleNo: n => `Puzzle ${n}`, find: s => `Find the best move for ${s}.`, more: 'Right! What comes next?',
    solved: 'Solved!', hinted: 'Solved with a hint', late: 'Now you have it', shown: 'This is the solution', wrong: s => `${s} isn’t it`, missed: 'Missed',
    wrongTest: 'This one counts as missed. You can still try to find the move.', wrongText: 'Try again, or look at the solution.', retry: 'Try again', next: 'Next puzzle', seeResult: 'See your result', toResult: 'Back to the result', stop: 'Stop',
    hint: 'Hint', hint2: 'Show the move', tip1: 'The marked piece has to move.', tip2: 'Play the move the arrow shows.', tipRule: 'With a hint your rating doesn’t go up.',
    why: s => `Why not ${s}?`, whyIs: (a, b) => `${a} runs into ${b}.`, whyWeak: 'It isn’t bad, but the solution is much stronger.', whyDraw: s => `${s} ends the game at once, and it’s only a draw.`,
    rating: 'Your puzzle rating', levelIs: s => `${s} level.`, give: n => `Give or take ${n} points for now. Every puzzle makes it more exact.`, levelUp: s => `New level: ${s}!`, levels: ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'],
    train: 'Start training', testHead: 'Your 10 puzzles', testSub: (a, b) => `You solved ${a} of ${b}. The number shows how hard a puzzle is. Tap one to see it again.`, difficulty: n => `Difficulty ${n}`,
    progress: 'Your progress', of: (a, b) => `${a} of ${b}`, factSolved: 'Solved', factBest: 'Best rating', factStreak: 'Longest streak', lastTen: (a, b) => `Solved ${a} of the last ${b}`,
    motifHead: 'Your motifs', motifSub: 'Puzzles solved at the first try', redo: n => `Practice ${n} missed puzzle${n === 1 ? '' : 's'}`, redoOf: (a, b) => `Missed puzzle ${a} of ${b}`, again: 'Take the test again',
    savedAccount: 'Your progress is saved with your Claude account, so you can go on with another device.', savedHere: 'Your progress is saved in this browser.',
    mate: n => `Mate in ${n}`, mate3: 'Mate in 3 or more', mateOne: 'The king is in check and has no way out.', mateMore: 'Move by move the king runs out of squares.',
    motifs: {
      smotheredMate: ['Smothered mate', 'A knight mates the king, which is boxed in by its own pieces.'], backRankMate: ['Back-rank mate', 'The king is stuck on the last rank behind its own pawns.'],
      doubleCheck: ['Double check', 'Two pieces give check at once, so the king has to move.'], interference: ['Interference', 'A piece steps in between and cuts the line between two enemy pieces.'],
      xRayAttack: ['X-ray attack', 'A piece works right through an enemy piece on the same line.'], intermezzo: ['In-between move', 'Before the expected move comes a stronger threat.'],
      zugzwang: ['Zugzwang', 'The opponent has to move, and every move makes things worse.'], skewer: ['Skewer', 'A valuable piece has to step aside and gives up the one behind it.'],
      fork: ['Fork', 'One piece attacks two targets at once.'], pin: ['Pin', 'A piece can’t move away because something more valuable stands behind it.'],
      discoveredAttack: ['Discovered attack', 'One piece moves away and opens the line for another.'], trappedPiece: ['Trapped piece', 'A piece has no safe square left.'],
      capturingDefender: ['Removing the defender', 'The piece that guards something important is captured first.'], attraction: ['Attraction', 'A piece is lured onto a bad square.'],
      deflection: ['Deflection', 'A defender is pulled away from its job.'], clearance: ['Clearance', 'A piece gets out of the way to free a square or a line.'],
      quietMove: ['Quiet move', 'No check and no capture, just a threat that can’t be stopped.'], hangingPiece: ['Hanging piece', 'A piece isn’t protected well enough and can be taken.'],
      promotion: ['Promotion', 'A pawn reaches the last rank and becomes a new piece.'], sacrifice: ['Sacrifice', 'Material is given up to get something better.'],
      defensiveMove: ['Defensive move', 'One exact move is needed to avoid losing something.'], advancedPawn: ['Advanced pawn', 'A pawn close to the last rank decides.'],
      exposedKing: ['Exposed king', 'The king has too few defenders around it.'], kingsideAttack: ['Kingside attack', 'An attack on the king after it castled short.'],
      pawnEndgame: ['Pawn endgame', 'Only kings and pawns are left.'], rookEndgame: ['Rook endgame', 'Besides the kings, only rooks and pawns are left.'], bishopEndgame: ['Bishop endgame', 'Besides the kings, only bishops and pawns are left.'],
      knightEndgame: ['Knight endgame', 'Besides the kings, only knights and pawns are left.'], queenEndgame: ['Queen endgame', 'Besides the kings, only queens and pawns are left.'],
      opening: ['Opening', 'A chance in the first moves of the game.'], middlegame: ['Middlegame', 'Calculate the exchanges to the end.'], endgame: ['Endgame', 'With few pieces left, every move counts.'],
    },
  },
  de: {
    introHead: 'Finde dein Level', introText: 'Löse 10 Aufgaben. Nach einer gelösten wird es schwerer, nach einer verpassten leichter. Danach passt jede Aufgabe zu deiner Wertung.',
    introNote: 'Nur dein erster Versuch zählt. Im Test gibt es keine Uhr und keine Tipps.', begin: 'Test starten', toTraining: 'Zurück zum Training', loading: 'Aufgaben werden geladen',
    count: (a, b) => `Aufgabe ${a} von ${b}`, puzzleNo: n => `Aufgabe ${n}`, find: s => `Finde den besten Zug für ${s}.`, more: 'Richtig! Wie geht es weiter?',
    solved: 'Gelöst!', hinted: 'Mit Tipp gelöst', late: 'Jetzt hast du es', shown: 'Das ist die Lösung', wrong: s => `${s} ist es nicht`, missed: 'Verpasst',
    wrongTest: 'Diese Aufgabe zählt als verpasst. Du kannst den Zug trotzdem noch suchen.', wrongText: 'Versuch es noch einmal oder sieh dir die Lösung an.', retry: 'Nochmal', next: 'Nächste Aufgabe', seeResult: 'Ergebnis ansehen', toResult: 'Zurück zum Ergebnis', stop: 'Beenden',
    hint: 'Tipp', hint2: 'Zug zeigen', tip1: 'Die markierte Figur muss ziehen.', tip2: 'Spiel den Zug, den der Pfeil zeigt.', tipRule: 'Mit Tipp steigt deine Wertung nicht.',
    why: s => `Warum nicht ${s}?`, whyIs: (a, b) => `Auf ${a} folgt ${b}.`, whyWeak: 'Das ist nicht schlecht, aber die Lösung ist viel stärker.', whyDraw: s => `${s} beendet die Partie sofort, und es ist nur remis.`,
    rating: 'Deine Aufgabenwertung', levelIs: s => `Level ${s}.`, give: n => `Vorerst auf etwa ${n} Punkte genau. Mit jeder Aufgabe wird die Zahl genauer.`, levelUp: s => `Neues Level: ${s}!`, levels: ['Bauer', 'Springer', 'Läufer', 'Turm', 'Dame', 'König'],
    train: 'Training starten', testHead: 'Deine 10 Aufgaben', testSub: (a, b) => `Du hast ${a} von ${b} gelöst. Die Zahl zeigt, wie schwer eine Aufgabe ist. Tippe auf eine, um sie noch einmal zu sehen.`, difficulty: n => `Schwierigkeit ${n}`,
    progress: 'Dein Fortschritt', of: (a, b) => `${a} von ${b}`, factSolved: 'Gelöst', factBest: 'Beste Wertung', factStreak: 'Längste Serie', lastTen: (a, b) => `${a} der letzten ${b} gelöst`,
    motifHead: 'Deine Motive', motifSub: 'Beim ersten Versuch gelöste Aufgaben', redo: n => n === 1 ? '1 verpasste Aufgabe üben' : `${n} verpasste Aufgaben üben`, redoOf: (a, b) => `Verpasste Aufgabe ${a} von ${b}`, again: 'Test wiederholen',
    savedAccount: 'Dein Fortschritt ist mit deinem Claude-Konto gespeichert. Du kannst auf einem anderen Gerät weitermachen.', savedHere: 'Dein Fortschritt ist in diesem Browser gespeichert.',
    mate: n => `Matt in ${n}`, mate3: 'Matt in 3 oder mehr', mateOne: 'Der König steht im Schach und hat keinen Ausweg.', mateMore: 'Zug für Zug gehen dem König die Felder aus.',
    motifs: {
      smotheredMate: ['Ersticktes Matt', 'Ein Springer setzt den König matt, den die eigenen Figuren einsperren.'], backRankMate: ['Grundreihenmatt', 'Der König sitzt auf der Grundreihe hinter den eigenen Bauern fest.'],
      doubleCheck: ['Doppelschach', 'Zwei Figuren geben zugleich Schach, also muss der König ziehen.'], interference: ['Verstellung', 'Eine Figur stellt sich dazwischen und trennt zwei gegnerische Figuren.'],
      xRayAttack: ['Röntgenangriff', 'Eine Figur wirkt durch eine gegnerische Figur hindurch.'], intermezzo: ['Zwischenzug', 'Vor dem erwarteten Zug kommt erst eine stärkere Drohung.'],
      zugzwang: ['Zugzwang', 'Der Gegner muss ziehen, und jeder Zug verschlechtert seine Lage.'], skewer: ['Spieß', 'Eine wertvolle Figur muss ausweichen und gibt die dahinter preis.'],
      fork: ['Gabel', 'Eine Figur greift zwei Ziele zugleich an.'], pin: ['Fesselung', 'Eine Figur kann nicht weg, weil hinter ihr etwas Wertvolleres steht.'],
      discoveredAttack: ['Abzugsangriff', 'Eine Figur zieht weg und öffnet die Linie für eine andere.'], trappedPiece: ['Gefangene Figur', 'Eine Figur hat kein sicheres Feld mehr.'],
      capturingDefender: ['Beseitigung der Deckung', 'Zuerst wird die Figur geschlagen, die etwas Wichtiges deckt.'], attraction: ['Hinlenkung', 'Eine Figur wird auf ein schlechtes Feld gelockt.'],
      deflection: ['Ablenkung', 'Ein Verteidiger wird von seiner Aufgabe weggezogen.'], clearance: ['Räumung', 'Eine Figur geht aus dem Weg und macht ein Feld oder eine Linie frei.'],
      quietMove: ['Stiller Zug', 'Kein Schach und kein Schlagen, nur eine Drohung, die sich nicht abwehren lässt.'], hangingPiece: ['Hängende Figur', 'Eine Figur ist nicht genug gedeckt und kann geschlagen werden.'],
      promotion: ['Umwandlung', 'Ein Bauer erreicht die letzte Reihe und wird zu einer neuen Figur.'], sacrifice: ['Opfer', 'Material wird hergegeben, um etwas Besseres zu bekommen.'],
      defensiveMove: ['Verteidigungszug', 'Ein genauer Zug ist nötig, um nichts zu verlieren.'], advancedPawn: ['Vorgerückter Bauer', 'Ein Bauer kurz vor der letzten Reihe entscheidet.'],
      exposedKing: ['Offener König', 'Der König hat zu wenig Verteidiger um sich.'], kingsideAttack: ['Königsangriff', 'Ein Angriff auf den kurz rochierten König.'],
      pawnEndgame: ['Bauernendspiel', 'Nur Könige und Bauern sind noch da.'], rookEndgame: ['Turmendspiel', 'Neben den Königen sind nur noch Türme und Bauern da.'], bishopEndgame: ['Läuferendspiel', 'Neben den Königen sind nur noch Läufer und Bauern da.'],
      knightEndgame: ['Springerendspiel', 'Neben den Königen sind nur noch Springer und Bauern da.'], queenEndgame: ['Damenendspiel', 'Neben den Königen sind nur noch Damen und Bauern da.'],
      opening: ['Eröffnung', 'Eine Chance in den ersten Zügen der Partie.'], middlegame: ['Mittelspiel', 'Rechne die Abtäusche bis zum Ende durch.'], endgame: ['Endspiel', 'Bei wenigen Figuren zählt jeder Zug.'],
    },
  },
};

export const T = {
  en: {
    lang: 'English',
    title: 'Schachkumpel', tag: 'Your chess buddy',
    paste: 'Paste your game (PGN)', wipe: 'Clear text',
    placeholder: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 …',
    analyze: 'Analyze game', stop: 'Stop', file: 'Open file', newGame: 'Analyze another game', close: 'Close',
    example: 'Example game', exampleLine: 'This is an example. Paste your own game above.',
    recent: 'Your last games', nMoves: n => `${n} move${n === 1 ? '' : 's'}`, remove: 'Remove',
    choose: n => `This text holds ${n} games. Which one?`,
    working: (a, b) => `Analyzing position ${a} of ${b}`, loading: 'Starting the engine',
    report: 'Report', board: 'Board', puzzles: 'Puzzles', bots: 'Play', review: 'Game review', ready: 'Your report is ready', white: 'White', black: 'Black',
    accuracy: 'Accuracy', rating: 'Game rating', start: 'Start review', keyMoments: 'Key moments', moveTypes: 'Move types',
    phases: ['Opening', 'Middlegame', 'Endgame'], openingLabel: 'Opening',
    practice: n => `Practice ${n} mistake${n === 1 ? '' : 's'}`, practiceNone: 'No mistakes to practice',
    advantage: 'Who was ahead', time: 'Time per move', timeHint: 'White above, Black below. Colored bars are key moves.', moves: 'Moves',
    copy: 'Copy PGN with evaluation', copied: 'Copied', copyFail: 'Copying was blocked. Select the text and copy it yourself:', save: 'Save as text file',
    settings: 'Settings', language: 'Language', shown: 'Display', about2: 'About this app', depth: 'Analysis', depths: ['Fast', 'Standard', 'Deep'], depthHint: ['A few seconds', 'Good for most games', 'Three to four times as long'],
    design: 'Colors and pieces', designHint: 'The whole app takes its colors from your board.', boardStyle: 'Board', surface: 'Surface', pieceStyle: 'Pieces', pieceColors: 'Piece colors',
    boards: { lagoon: 'Lagoon', ocean: 'Ocean', forest: 'Forest', berry: 'Berry', lavender: 'Lavender', sunset: 'Sunset', candy: 'Candy', ice: 'Ice', wood: 'Wood', night: 'Night', print: 'Print', own: 'Your own' },
    surfaces: { plain: 'Plain', hatched: 'Hatched', wood: 'Wood', marble: 'Marble', gloss: 'Glossy' },
    sets: { classic: 'Classic', flat: 'Two-tone', shaded: '3D', symbols: 'Symbols', letters: 'Letters', pixel: 'Pixel' },
    tones: { ink: 'Black, white', ivory: 'Ivory', sky: 'Sky', gold: 'Gold', mint: 'Mint', rose: 'Rose', coral: 'Coral', own: 'Your own' },
    lightSquares: 'Light squares', darkSquares: 'Dark squares', lightPieces: 'White’s pieces', darkPieces: 'Black’s pieces', tooClose: 'These two colors are hard to tell apart.', shuffle: 'Surprise me', reset: 'Reset', best: 'Show the best move as an arrow', buzz: 'Vibrate on moves', bestNow: s => `Best move now: ${s}`, betterWas: s => `Better was: ${s}`, arrows: 'Show the coach’s arrows', badges: 'Show move types on the board', coords: 'Show coordinates',
    focus: 'Key moves for', both: 'Both',
    first: 'First move', prev: 'Back', next: 'Forward', last: 'Last move', play: 'Play moves', pause: 'Pause', key: 'Next key move', flip: 'Turn board',
    showBest: 'Best move', showReply: 'What follows', retry: 'Try again', solution: 'Show solution', cancel: 'Back to game', undo: 'Take back', nextTask: 'Next one',
    task: s => `Find a better move for ${s}.`, taskOf: (a, b) => `Mistake ${a} of ${b}`,
    right: s => `${s} is the best move.`, fine: s => `${s} is good too.`, wrong: s => `${s} isn't it. Try once more.`, checking: 'Checking your move', solved: s => `The best move was ${s}.`,
    done: (a, b) => `You solved ${a} of ${b}.`, went: s => `The game went ${s}.`,
    exploring: 'Your own line', thinking: 'Engine is thinking', depthAt: d => `Depth ${d}`,
    startPos: 'Starting position', startHint: 'Step through the game with the arrows, or move a piece to try your own idea.',
    evalOf: 'Evaluation', spent: 'Time used',
    classes: { brilliant: 'Brilliant', great: 'Great', tricky: 'Tricky', best: 'Best', excellent: 'Excellent', good: 'Good', book: 'Book', inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Miss', blunder: 'Blunder' },
    about: {
      brilliant: 'A sound piece sacrifice in a game that wasn’t won yet.', great: 'The only good move. Any other one would have been a mistake.', tricky: 'Not the best move, but it sets the opponent a real problem.',
      best: 'The engine’s first choice.', excellent: 'Almost as good as the best move.', good: 'A solid move, but there was a better one.', book: 'A known opening move.',
      inaccuracy: 'A small step in the wrong direction.', mistake: 'A clear step in the wrong direction.', miss: 'A chance that went by: a quick mate, or a mistake by the opponent.', blunder: 'A serious error that can cost the game.',
    },
    noneOf: 'No moves of this type.', tapRow: 'Tap a row to see the moves.',
    result: { mate: s => `${s} won by checkmate`, time: s => `${s} won on time`, resign: s => `${s} won by resignation`, left: s => `${s} won, the opponent left`, win: s => `${s} won`, draw: 'Draw', stalemate: 'Draw by stalemate', repetition: 'Draw by repetition', agreed: 'Draw by agreement', material: 'Draw, not enough pieces to mate', fifty: 'Draw by the 50-move rule', open: 'No result given' },
    views: 'Views', days: n => `${n} day${n === 1 ? '' : 's'} per move`, minutes: 'min', seconds: 's',
    err: {
      empty: 'Paste the moves of a game first.', none: 'No chess moves found in this text. Copy the whole PGN, for example from the Share menu of your chess site.',
      link: 'That is a link, and this page can’t open links. Open the game in your chess app, tap Share and copy the PGN.',
      variant: v => `This is a ${v} game. Only standard chess can be analyzed.`, fen: 'The starting position in this PGN can’t be read.',
      illegal: (n, s) => `Move ${n} (${s}) isn’t possible in this position, so only the moves before it are analyzed.`, illegalAll: s => `The first move (${s}) isn’t possible. Check the text.`,
      engine: 'The chess engine couldn’t start in this browser. Update the app or open this page in a current browser.', load: 'A part of this page didn’t load. Check your connection and reload.',
      over: 'This game has no moves to analyze.',
    },
    how: 'How the numbers are made',
    howText: n => [
      'Stockfish 19 checks every position on your own device. Your games are not sent anywhere.',
      'Move types follow the expected points a move gives away: under 0.02 excellent, under 0.05 good, under 0.10 inaccuracy, under 0.20 mistake, above that blunder. These are the limits Chess.com publishes. The player’s rating counts, as it does there: the stronger the player, the more a slip costs.',
      'A brilliant move is a sound piece sacrifice, a great move is the only good one, and a miss lets a mistake of the opponent go unpunished. Chess.com doesn’t publish every detail of its rules, so a label can differ now and then.',
      'Accuracy uses the formula Lichess publishes. Chess.com keeps its own formula private, so expect a few points of difference.',
      `Game rating compares the quality of the moves with ${n} real rated games. If the PGN includes the players’ ratings, they count too. One game is a small sample, so read it as a rough guide.`,
      'The puzzles come from real Lichess games. Their difficulty was measured on the people who tried to solve them. The test weighs your 10 answers against that difficulty, and after it every puzzle moves your rating a little. A puzzle rating is not a game rating and is often higher.',
      'The bots think with Stockfish, too. It rates every legal move, and each bot picks from that list according to its strength and taste. The numbers next to their names were measured in test games and are rough.',
      'This page does not belong to Chess.com or Lichess.',
    ],
    credit: 'Engine: Stockfish (GPLv3)', source: 'source code', names: 'Opening names: lichess-org/chess-openings (CC0). Puzzles: Lichess puzzle database (CC0)',
    pz: PZ.en, bt: BT.en,
  },
  de: {
    lang: 'Deutsch',
    title: 'Schachkumpel', tag: '',
    paste: 'Partie einfügen (PGN)', wipe: 'Text löschen',
    placeholder: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 …',
    analyze: 'Partie analysieren', stop: 'Abbrechen', file: 'Datei öffnen', newGame: 'Andere Partie analysieren', close: 'Schließen',
    example: 'Beispielpartie', exampleLine: 'Das ist ein Beispiel. Füge oben deine eigene Partie ein.',
    recent: 'Deine letzten Partien', nMoves: n => n === 1 ? '1 Zug' : `${n} Züge`, remove: 'Entfernen',
    choose: n => `Dieser Text enthält ${n} Partien. Welche soll es sein?`,
    working: (a, b) => `Stellung ${a} von ${b} wird analysiert`, loading: 'Engine startet',
    report: 'Bericht', board: 'Brett', puzzles: 'Aufgaben', bots: 'Spielen', review: 'Partieanalyse', ready: 'Dein Bericht ist fertig', white: 'Weiß', black: 'Schwarz',
    accuracy: 'Genauigkeit', rating: 'Partiewertung', start: 'Partie durchgehen', keyMoments: 'Schlüsselmomente', moveTypes: 'Zugarten',
    phases: ['Eröffnung', 'Mittelspiel', 'Endspiel'], openingLabel: 'Eröffnung',
    practice: n => n === 1 ? '1 Fehler üben' : `${n} Fehler üben`, practiceNone: 'Keine Fehler zum Üben',
    advantage: 'Wer vorne lag', time: 'Zeit pro Zug', timeHint: 'Weiß oben, Schwarz unten. Farbige Balken sind Schlüsselzüge.', moves: 'Züge',
    copy: 'PGN mit Bewertung kopieren', copied: 'Kopiert', copyFail: 'Kopieren wurde blockiert. Markiere den Text und kopiere ihn selbst:', save: 'Als Textdatei sichern',
    settings: 'Einstellungen', language: 'Sprache', shown: 'Anzeige', about2: 'Über die App', depth: 'Analyse', depths: ['Schnell', 'Standard', 'Tief'], depthHint: ['Wenige Sekunden', 'Gut für die meisten Partien', 'Dauert drei- bis viermal so lang'],
    design: 'Farben und Figuren', designHint: 'Die ganze App übernimmt die Farben deines Bretts.', boardStyle: 'Brett', surface: 'Oberfläche', pieceStyle: 'Figuren', pieceColors: 'Figurenfarben',
    boards: { lagoon: 'Lagune', ocean: 'Ozean', forest: 'Wald', berry: 'Beere', lavender: 'Lavendel', sunset: 'Abendrot', candy: 'Bonbon', ice: 'Eis', wood: 'Holz', night: 'Nacht', print: 'Druck', own: 'Eigenes' },
    surfaces: { plain: 'Glatt', hatched: 'Linien', wood: 'Holz', marble: 'Marmor', gloss: 'Glanz' },
    sets: { classic: 'Klassisch', flat: 'Zweifarbig', shaded: '3D', symbols: 'Symbole', letters: 'Buchstaben', pixel: 'Pixel' },
    tones: { ink: 'Schwarz-weiß', ivory: 'Elfenbein', sky: 'Himmel', gold: 'Gold', mint: 'Minze', rose: 'Rose', coral: 'Koralle', own: 'Eigene' },
    lightSquares: 'Helle Felder', darkSquares: 'Dunkle Felder', lightPieces: 'Weiße Figuren', darkPieces: 'Schwarze Figuren', tooClose: 'Diese zwei Farben sind schwer zu unterscheiden.', shuffle: 'Überrasch mich', reset: 'Zurücksetzen', best: 'Besten Zug als Pfeil zeigen', buzz: 'Bei Zügen vibrieren', bestNow: s => `Bester Zug jetzt: ${s}`, betterWas: s => `Besser war: ${s}`, arrows: 'Pfeile des Trainers zeigen', badges: 'Zugarten auf dem Brett zeigen', coords: 'Koordinaten zeigen',
    focus: 'Schlüsselzüge für', both: 'Beide',
    first: 'Erster Zug', prev: 'Zurück', next: 'Vor', last: 'Letzter Zug', play: 'Züge abspielen', pause: 'Pause', key: 'Nächster Schlüsselzug', flip: 'Brett drehen',
    showBest: 'Bester Zug', showReply: 'Was folgt', retry: 'Nochmal', solution: 'Lösung zeigen', cancel: 'Zurück zur Partie', undo: 'Zurücknehmen', nextTask: 'Nächster Fehler',
    task: s => `Finde einen besseren Zug für ${s}.`, taskOf: (a, b) => `Fehler ${a} von ${b}`,
    right: s => `${s} ist der beste Zug.`, fine: s => `${s} ist auch gut.`, wrong: s => `${s} ist es nicht. Versuch es noch einmal.`, checking: 'Dein Zug wird geprüft', solved: s => `Der beste Zug war ${s}.`,
    done: (a, b) => `Du hast ${a} von ${b} gelöst.`, went: s => `In der Partie kam ${s}.`,
    exploring: 'Deine eigene Variante', thinking: 'Engine rechnet', depthAt: d => `Tiefe ${d}`,
    startPos: 'Ausgangsstellung', startHint: 'Geh die Partie mit den Pfeilen durch oder zieh eine Figur, um eine eigene Idee zu testen.',
    evalOf: 'Bewertung', spent: 'Bedenkzeit',
    classes: { brilliant: 'Brillant', great: 'Großartig', tricky: 'Trickreich', best: 'Bester Zug', excellent: 'Ausgezeichnet', good: 'Gut', book: 'Theorie', inaccuracy: 'Ungenauigkeit', mistake: 'Fehler', miss: 'Verpasst', blunder: 'Patzer' },
    about: {
      brilliant: 'Ein korrektes Figurenopfer in einer Partie, die noch nicht gewonnen war.', great: 'Der einzige gute Zug. Jeder andere wäre ein Fehler gewesen.', tricky: 'Nicht der beste Zug, aber er stellt den Gegner vor ein echtes Problem.',
      best: 'Die erste Wahl der Engine.', excellent: 'Fast so gut wie der beste Zug.', good: 'Ein solider Zug, es gab aber einen besseren.', book: 'Ein bekannter Eröffnungszug.',
      inaccuracy: 'Ein kleiner Schritt in die falsche Richtung.', mistake: 'Ein deutlicher Schritt in die falsche Richtung.', miss: 'Eine verpasste Chance: ein schnelles Matt oder ein Fehler des Gegners.', blunder: 'Ein schwerer Fehler, der die Partie kosten kann.',
    },
    noneOf: 'Keine Züge dieser Art.', tapRow: 'Tippe auf eine Zeile, um die Züge zu sehen.',
    result: { mate: s => `${s} gewann durch Schachmatt`, time: s => `${s} gewann auf Zeit`, resign: s => `${s} gewann durch Aufgabe`, left: s => `${s} gewann, der Gegner ging`, win: s => `${s} gewann`, draw: 'Remis', stalemate: 'Remis durch Patt', repetition: 'Remis durch Stellungswiederholung', agreed: 'Remis durch Einigung', material: 'Remis, zu wenig Material zum Matt', fifty: 'Remis nach der 50-Züge-Regel', open: 'Kein Ergebnis angegeben' },
    views: 'Ansichten', days: n => `${n} Tag${n === 1 ? '' : 'e'} pro Zug`, minutes: 'Min.', seconds: 's',
    err: {
      empty: 'Füge zuerst die Züge einer Partie ein.', none: 'In diesem Text sind keine Schachzüge. Kopiere das ganze PGN, zum Beispiel aus dem Teilen-Menü deiner Schachseite.',
      link: 'Das ist ein Link, und diese Seite kann keine Links öffnen. Öffne die Partie in deiner Schach-App, tippe auf Teilen und kopiere das PGN.',
      variant: v => `Das ist eine ${v}-Partie. Nur normales Schach lässt sich analysieren.`, fen: 'Die Ausgangsstellung in diesem PGN ist nicht lesbar.',
      illegal: (n, s) => `Zug ${n} (${s}) ist in dieser Stellung nicht möglich, deshalb werden nur die Züge davor analysiert.`, illegalAll: s => `Der erste Zug (${s}) ist nicht möglich. Prüfe den Text.`,
      engine: 'Die Schach-Engine konnte in diesem Browser nicht starten. Aktualisiere die App oder öffne die Seite in einem aktuellen Browser.', load: 'Ein Teil dieser Seite wurde nicht geladen. Prüfe deine Verbindung und lade neu.',
      over: 'Diese Partie hat keine Züge zum Analysieren.',
    },
    how: 'So entstehen die Zahlen',
    howText: n => [
      'Stockfish 19 prüft jede Stellung direkt auf deinem Gerät. Deine Partien werden nirgendwohin geschickt.',
      'Die Zugarten richten sich danach, wie viele erwartete Punkte ein Zug verschenkt: unter 0,02 ausgezeichnet, unter 0,05 gut, unter 0,10 Ungenauigkeit, unter 0,20 Fehler, darüber Patzer. Diese Grenzen veröffentlicht Chess.com. Wie dort zählt auch die Wertungszahl: Je stärker der Spieler, desto teurer der Ausrutscher.',
      'Brillant ist ein korrektes Figurenopfer, großartig der einzige gute Zug, und bei „Verpasst“ blieb ein Fehler des Gegners ungestraft. Chess.com veröffentlicht nicht jede Einzelheit seiner Regeln, deshalb kann eine Zugart ab und zu abweichen.',
      'Die Genauigkeit folgt der Formel, die Lichess veröffentlicht. Chess.com hält seine Formel geheim, rechne also mit ein paar Punkten Unterschied.',
      `Die Partiewertung vergleicht die Qualität der Züge mit ${n} echten gewerteten Partien. Stehen Wertungszahlen im PGN, zählen sie mit. Eine einzelne Partie sagt wenig aus, nimm die Zahl als groben Anhaltspunkt.`,
      'Die Aufgaben stammen aus echten Lichess-Partien. Ihre Schwierigkeit wurde an den Leuten gemessen, die sie lösen wollten. Der Test wägt deine 10 Antworten gegen diese Schwierigkeit ab, danach verschiebt jede Aufgabe deine Wertung ein wenig. Eine Aufgabenwertung ist keine Partiewertung und liegt oft höher.',
      'Auch die Bots denken mit Stockfish. Es bewertet jeden legalen Zug, und jeder Bot wählt daraus nach seiner Stärke und seinem Geschmack. Die Zahlen neben den Namen wurden in Testpartien gemessen und sind grob.',
      'Diese Seite gehört nicht zu Chess.com oder Lichess.',
    ],
    credit: 'Engine: Stockfish (GPLv3)', source: 'Quellcode', names: 'Eröffnungsnamen: lichess-org/chess-openings (CC0). Aufgaben: Lichess-Aufgabendatenbank (CC0)',
    pz: PZ.de, bt: BT.de,
  },
};

// Move text with the piece letters of the language
export const san = (lang, s) => lang === 'de' ? s.replace(/^[NBRQK]/, c => GERMAN_PIECE[c]).replace(/=([NBRQ])/, (m, c) => '=' + GERMAN_PIECE[c]) : s;

export const decimal = (lang, v, d = 1) => v.toFixed(d).replace('.', lang === 'de' ? ',' : '.');

export function evalText(lang, s) {
  if (!s) return '';
  if (s.mate !== null && s.mate !== undefined) return s.mate === 0 ? '#' : (s.mate > 0 ? '+M' : '−M') + Math.abs(s.mate);
  const v = Math.abs(s.cp) / 100, t = decimal(lang, v, v >= 10 ? 0 : 1);
  return Number(v.toFixed(1)) === 0 ? decimal(lang, 0) : (s.cp > 0 ? '+' : '−') + t;
}

/* Coach sentences */
const EN = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const DE = [null, ['Bauer', 'Bauern', 'm', 'Bauern'], ['Springer', 'Springer', 'm', 'Springer'], ['Läufer', 'Läufer', 'm', 'Läufer'], ['Turm', 'Turm', 'm', 'Türme'], ['Dame', 'Dame', 'f', 'Damen'], ['König', 'König', 'm', 'Könige']];
const nom = k => (DE[k][2] === 'm' ? 'der ' : 'die ') + DE[k][0];
const acc = k => (DE[k][2] === 'm' ? 'den ' : 'die ') + DE[k][1];
const one = k => (DE[k][2] === 'm' ? 'einen ' : 'eine ') + DE[k][1];
const sq = squareName;

const IDEA = {
  en: {
    mate: () => 'it is checkmate', stalemate: () => 'it is stalemate, so the game is drawn', mateIn: x => x.n === 1 ? 'it forces mate on the next move' : `it forces mate in ${x.n}`,
    promote: x => `the pawn becomes a ${EN[x.piece]}`, exchange: () => 'it wins the exchange', wins: x => `it wins the ${x.free ? 'unprotected ' : ''}${EN[x.piece]} on ${sq(x.sq)}`,
    retakes: x => `it takes back on ${sq(x.sq)}`, fork: x => x.a === x.b ? `it attacks two ${EN[x.a]}s at once` : `it forks the ${EN[x.a]} and the ${EN[x.b]}`,
    skewer: x => `it skewers the ${EN[x.a]} and the ${EN[x.b]} behind it`, discovered: x => `it uncovers an attack on the ${EN[x.target]}`, discoveredCheck: () => 'it is a discovered check',
    threatMate: x => `it threatens mate with ${x.san}`, pin: x => `it pins the ${EN[x.a]} to the ${EN[x.b]}`, pawn: () => 'it wins a pawn',
    castle: () => 'it brings the king to safety and the rook into play', takes: x => `it takes the ${EN[x.piece]} on ${sq(x.sq)}`, gives: x => `it gives up the ${EN[x.a]} for the ${EN[x.b]}`, trade: x => `it trades ${EN[x.piece]}s`, swap: x => `it trades a ${EN[x.a]} for a ${EN[x.b]}`,
    threat: x => `it threatens the ${EN[x.piece]} on ${sq(x.sq)}`, saves: x => `it gets the ${EN[x.piece]} out of danger`, protects: x => `it protects the ${EN[x.piece]} on ${sq(x.sq)}`,
    passed: () => 'it pushes the passed pawn', openFile: x => `it takes the open ${x.file}-file`, halfFile: x => `it takes the half-open ${x.file}-file`,
    develops: x => `it develops the ${EN[x.piece]}`, centre: () => 'it takes space in the center', king: () => 'it brings the king into play', check: () => 'it gives check',
  },
  de: {
    mate: () => 'das ist Schachmatt', stalemate: () => 'das ist Patt, also remis', mateIn: x => x.n === 1 ? 'das erzwingt Matt im nächsten Zug' : `das erzwingt Matt in ${x.n}`,
    promote: x => `der Bauer wird ${DE[x.piece][2] === 'f' ? 'zur' : 'zum'} ${DE[x.piece][1]}`, exchange: () => 'das gewinnt die Qualität',
    wins: x => `das gewinnt ${x.free ? (DE[x.piece][2] === 'm' ? 'den ungedeckten ' : 'die ungedeckte ') + DE[x.piece][1] : acc(x.piece)} auf ${sq(x.sq)}`,
    retakes: x => `das schlägt auf ${sq(x.sq)} zurück`, fork: x => x.a === x.b ? `das greift zwei ${DE[x.a][3]} zugleich an` : `das ist eine Gabel auf ${DE[x.a][1]} und ${DE[x.b][1]}`,
    skewer: x => `das ist ein Spieß auf ${DE[x.a][1]} und ${DE[x.b][1]}`, discovered: x => `das öffnet einen Abzugsangriff auf ${acc(x.target)}`, discoveredCheck: () => 'das ist ein Abzugsschach',
    threatMate: x => `das droht Matt mit ${x.san}`, pin: x => `das fesselt ${acc(x.a)} an ${acc(x.b)}`, pawn: () => 'das gewinnt einen Bauern',
    castle: () => 'das bringt den König in Sicherheit und den Turm ins Spiel', takes: x => `das schlägt ${acc(x.piece)} auf ${sq(x.sq)}`, gives: x => `das gibt ${acc(x.a)} für ${acc(x.b)}`, trade: x => `das tauscht die ${DE[x.piece][3]} ab`, swap: x => `das tauscht ${one(x.a)} gegen ${one(x.b)}`,
    threat: x => `das bedroht ${acc(x.piece)} auf ${sq(x.sq)}`, saves: x => `das bringt ${acc(x.piece)} in Sicherheit`, protects: x => `das deckt ${acc(x.piece)} auf ${sq(x.sq)}`,
    passed: () => 'das schiebt den Freibauern vor', openFile: x => `das besetzt die offene ${x.file}-Linie`, halfFile: x => `das besetzt die halboffene ${x.file}-Linie`,
    develops: x => `das entwickelt ${acc(x.piece)}`, centre: () => 'das nimmt Raum im Zentrum', king: () => 'das aktiviert den König', check: () => 'das gibt Schach',
  },
};
function ideaText(lang, x) {
  return IDEA[lang][x.k]({ ...x, san: x.san && san(lang, x.san) });
}

const LEVEL = {
  en: { 3: 'winning', 2: 'clearly better', 1: 'slightly better', [-1]: 'slightly worse', [-2]: 'clearly worse', [-3]: 'losing' },
  de: { 3: 'auf Gewinn', 2: 'klar besser', 1: 'etwas besser', [-1]: 'etwas schlechter', [-2]: 'klar schlechter', [-3]: 'auf Verlust' },
};
const loot = {
  en: x => { const [a, ...more] = x.own, [t, ...rest] = x.theirs; return more.length || rest.length || !a ? 'material' : t ? `the ${EN[a]} for a ${EN[t]}` : `a ${EN[a]}`; },
  de: x => { const [a, ...more] = x.own, [t, ...rest] = x.theirs; return more.length || rest.length || !a ? 'Material' : t ? `${acc(a)} für ${one(t)}` : one(a); },
};

// White's expected points -> "White is slightly better."
export function stateText(lang, white) {
  const d = white - 0.5, a = Math.abs(d), n = a >= 0.38 ? 3 : a >= 0.17 ? 2 : a >= 0.055 ? 1 : 0, s = d > 0 ? T[lang].white : T[lang].black;
  if (lang === 'de') return n ? `${s} steht ${LEVEL.de[n]}.` : 'Die Stellung ist ausgeglichen.';
  return n ? `${s} is ${LEVEL.en[n]}.` : 'The position is equal.';
}

const NOTE = {
  en: {
    own: x => cap(ideaText('en', x.idea)) + '.', forced: () => 'It is the only legal move.', tricky: x => x.hard ? 'The opponent has only one good answer.' : 'It isn’t the best move, but the opponent has to find the right answer.',
    only: x => ({ 3: 'No other move keeps the win.', 2: 'No other move keeps the advantage.', 1: 'No other move keeps the advantage.', 0: 'No other move holds the balance.' }[x.level] || 'Every other move is much worse.'),
    punishes: x => `It punishes ${x.san}.`,
    sacrifice: x => `${x.moved ? `It sacrifices the ${EN[x.piece]}` : `It leaves the ${EN[x.piece]} on ${sq(x.sq)} to be taken`} and ${x.mate ? (x.mate === 1 ? 'forces mate on the next move' : `forces mate in ${x.mate}`) : x.level >= 3 ? 'wins' : x.level > 0 ? 'keeps the upper hand' : 'holds the balance'}.`,
    allowsMate: x => x.n === 1 ? `It allows mate with ${x.san}.` : `It allows mate in ${x.n}, starting with ${x.san}.`,
    hangs: x => x.exchange ? `${x.san} wins the exchange.` : x.piece === 1 ? `It costs the pawn on ${sq(x.sq)}: ${x.san}.` : x.free ? `The ${EN[x.piece]} on ${sq(x.sq)} is unprotected, and ${x.san} wins it.` : `${x.san} wins the ${EN[x.piece]} on ${sq(x.sq)}.`,
    allows: x => `It allows ${x.san}: ${ideaText('en', x.idea)}.`, loses: x => `It loses ${loot.en(x)} after ${x.san}.`,
    better: x => x.idea ? `${x.san} was better: ${ideaText('en', x.idea)}.` : `${x.san} was better.`,
    turns: x => { const s = x.side > 0 ? 'White' : 'Black'; return x.from === 0 ? `The game was equal, now ${s} is ${LEVEL.en[x.to]}.` : x.to === 0 ? `${s} was ${LEVEL.en[x.from]}, now the game is equal.` : `${s} was ${LEVEL.en[x.from]} and is now ${x.to > 0 ? 'only ' : ''}${LEVEL.en[x.to]}.`; },
    state: x => stateText('en', x.white),
  },
  de: {
    own: x => cap(ideaText('de', x.idea)) + '.', forced: () => 'Das ist der einzige legale Zug.', tricky: x => x.hard ? 'Der Gegner hat nur eine gute Antwort.' : 'Der beste Zug ist es nicht, aber der Gegner muss die richtige Antwort finden.',
    only: x => ({ 3: 'Kein anderer Zug hält den Gewinn fest.', 2: 'Kein anderer Zug hält den Vorteil.', 1: 'Kein anderer Zug hält den Vorteil.', 0: 'Kein anderer Zug hält das Gleichgewicht.' }[x.level] || 'Jeder andere Zug ist viel schlechter.'),
    punishes: x => `Das bestraft ${x.san}.`,
    sacrifice: x => `${x.moved ? `Das opfert ${acc(x.piece)}` : `Das lässt ${acc(x.piece)} auf ${sq(x.sq)} einstehen`} und ${x.mate ? (x.mate === 1 ? 'erzwingt Matt im nächsten Zug' : `erzwingt Matt in ${x.mate}`) : x.level >= 3 ? 'gewinnt' : x.level > 0 ? 'behält die Oberhand' : 'hält das Gleichgewicht'}.`,
    allowsMate: x => x.n === 1 ? `Das erlaubt Matt mit ${x.san}.` : `Das erlaubt Matt in ${x.n}, beginnend mit ${x.san}.`,
    hangs: x => x.exchange ? `${x.san} gewinnt die Qualität.` : x.piece === 1 ? `Das kostet den Bauern auf ${sq(x.sq)}: ${x.san}.` : x.free ? `${cap(nom(x.piece))} auf ${sq(x.sq)} ist ungedeckt, ${x.san} gewinnt ${DE[x.piece][2] === 'm' ? 'ihn' : 'sie'}.` : `${x.san} gewinnt ${acc(x.piece)} auf ${sq(x.sq)}.`,
    allows: x => `Das erlaubt ${x.san}: ${cap(ideaText('de', x.idea))}.`, loses: x => `Das verliert nach ${x.san} ${loot.de(x)}.`,
    better: x => x.idea ? `Besser war ${x.san}: ${cap(ideaText('de', x.idea))}.` : `Besser war ${x.san}.`,
    turns: x => { const s = x.side > 0 ? 'Weiß' : 'Schwarz'; return x.from === 0 ? `Die Stellung war ausgeglichen, jetzt steht ${s} ${LEVEL.de[x.to]}.` : x.to === 0 ? `${s} stand ${LEVEL.de[x.from]}, jetzt ist die Stellung ausgeglichen.` : `${s} stand ${LEVEL.de[x.from]} und steht jetzt ${x.to > 0 ? 'nur noch ' : ''}${LEVEL.de[x.to]}.`; },
    state: x => stateText('de', x.white),
  },
};
export const noteText = (lang, x) => NOTE[lang][x.k]({ ...x, san: x.san && san(lang, x.san) });

export const bestWas = (lang, s, idea) => T[lang].solved(san(lang, s)).slice(0, -1) + (idea ? ': ' + (lang === 'de' ? cap(ideaText('de', idea)) : ideaText('en', idea)) : '') + '.';

const HEAD = {
  en: { brilliant: s => `${s} is brilliant!`, great: s => `${s} is a great move.`, tricky: s => `${s} is a tricky move.`, best: s => `${s} is the best move.`, excellent: s => `${s} is excellent.`, good: s => `${s} is a good move.`, book: s => `${s} is a book move.`, inaccuracy: s => `${s} is inaccurate.`, mistake: s => `${s} is a mistake.`, miss: s => `${s} misses a chance.`, blunder: s => `${s} is a blunder.` },
  de: { brilliant: s => `${s} ist brillant!`, great: s => `${s} ist großartig.`, tricky: s => `${s} ist trickreich.`, best: s => `${s} ist der beste Zug.`, excellent: s => `${s} ist ausgezeichnet.`, good: s => `${s} ist ein guter Zug.`, book: s => `${s} ist ein Theoriezug.`, inaccuracy: s => `${s} ist ungenau.`, mistake: s => `${s} ist ein Fehler.`, miss: s => `${s} verpasst eine Chance.`, blunder: s => `${s} ist ein Patzer.` },
};
export const headText = (lang, cls, s) => HEAD[lang][cls](san(lang, s));

// Two or three sentences about the whole game. f: facts from app.js
export function summaryText(lang, f) {
  const out = [];
  const w = lang === 'de' ? 'Weiß' : 'White', b = lang === 'de' ? 'Schwarz' : 'Black';
  const gap = Math.abs(f.wAcc - f.bAcc), s = f.wAcc > f.bAcc ? w : b;
  if (lang === 'de') {
    out.push(gap < 3 ? 'Beide Seiten spielten etwa gleich genau.' : gap < 12 ? `${s} spielte etwas genauer.` : `${s} spielte deutlich genauer.`);
    if (f.turn) out.push(`Der Wendepunkt war ${f.turn.no}${san(lang, f.turn.san)}: ${f.turn.state}`);
    else out.push(f.decided ? 'Einen einzelnen großen Fehler gab es nicht, der Vorteil wuchs Schritt für Schritt.' : f.edge < 0.3 ? 'Keine Seite kam entscheidend in Vorteil.' : `Schlussstellung: ${stateText('de', f.last)}`);
  } else {
    out.push(gap < 3 ? 'Both sides played about equally accurately.' : gap < 12 ? `${s} played a little more accurately.` : `${s} played far more accurately.`);
    if (f.turn) out.push(`The turning point was ${f.turn.no}${f.turn.san}: ${f.turn.state}`);
    else out.push(f.decided ? 'There was no single big mistake, the advantage grew step by step.' : f.edge < 0.3 ? 'Neither side got a decisive advantage.' : `Final position: ${stateText('en', f.last)}`);
  }
  return out.join(' ');
}
