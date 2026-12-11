// EngLearn — banco curado de cápsulas diarias (Daily Drops).
// Marcado en los párrafos: [[id|texto visible]] convierte el texto en una palabra
// tocable que abre su ficha de la bóveda (id = vault[].id).
// Progresión: días 1–3 A2+, días 4–6 B1−, día 7 B1. Desde el día 8, el modo IA
// genera nuevas cápsulas con esta misma estructura.

export const DROPS = [
  // ───────────────────────────── DÍA 1 ─────────────────────────────
  {
    id: "d01",
    forYou: "Porque escuchas Twenty One Pilots",
    smalltalk: { en: "Did you know the name Twenty One Pilots comes from an Arthur Miller play?", es: "¿Sabías que el nombre Twenty One Pilots viene de una obra de Arthur Miller?" },
    deeper: { label: "All My Sons, la obra de Arthur Miller", query: "All My Sons" },
    level: "A2+",
    minutes: 15,
    kicker: "Música · Teatro",
    title: "The dark secret behind a band name",
    hook: [
      "In 2009, a young musician named Tyler Joseph was studying theater in Ohio. In class, he read a famous American play: All My Sons (1947), by Arthur Miller.",
      "The story happens after World War II. A businessman named Joe Keller made airplane parts for the army. One day, he discovered that some parts were broken. He had a choice: tell the truth and lose money, or [[cut-corners|cut corners]] and send them anyway.",
      "He sent them. Because of that, 21 pilots died. Even worse, Joe let his business partner [[take-the-blame|take the blame]], and for years he [[get-away-with|got away with it]]. But the truth always comes back: in the end, his own son [[find-out|found out]].",
      "Tyler felt the story was about a choice we all face: doing what is right, or doing what is easy. So when he [[come-up-with|came up with]] a name for his band, he chose Twenty One Pilots — a name that [[stand-for|stands for]] a promise: never choose the easy, wrong path.",
    ],
    fact: "Arthur Miller también escribió Death of a Salesman, ganó el Premio Pulitzer y estuvo casado con Marilyn Monroe.",
    vault: [
      {
        id: "come-up-with",
        term: "come up with",
        pron: "cam-ÁP-wiz",
        meaning: "Se te ocurre o inventas algo: una idea, un nombre, una solución.",
        examples: [
          { kind: "daily", en: "I need to come up with a gift idea for my mom." },
          { kind: "culture", en: "Tyler came up with the band name after reading a play." },
        ],
        match: ["\\b(come|comes|came|coming) up with\\b"],
      },
      {
        id: "cut-corners",
        term: "cut corners",
        pron: "cat-CÓR-ners",
        meaning: "Hacer algo a la ligera o mal para ahorrar tiempo o dinero.",
        examples: [
          { kind: "daily", en: "Good restaurants never cut corners with their ingredients." },
          { kind: "culture", en: "The movie looked cheap — the studio cut corners on the effects." },
        ],
        match: ["\\b(cut|cuts|cutting) corners\\b"],
      },
      {
        id: "take-the-blame",
        term: "take the blame",
        pron: "teik-de-BLÉIM",
        meaning: "Cargar con la culpa, sea tuya o de otra persona.",
        examples: [
          { kind: "daily", en: "My brother broke the window, but I took the blame." },
          { kind: "culture", en: "In the play, Joe's partner took the blame for the 21 pilots." },
        ],
        match: ["\\b(take|takes|took|taking|taken) the blame\\b"],
      },
      {
        id: "get-away-with",
        term: "get away with (it)",
        pron: "guet-a-UÉI-wiz",
        meaning: "Hacer algo malo sin recibir castigo: «salirse con la suya».",
        examples: [
          { kind: "daily", en: "He never studies, but he always gets away with it." },
          { kind: "culture", en: "In heist movies, the villain almost gets away with the perfect plan." },
        ],
        match: ["\\b(get|gets|got|getting|gotten) away with\\b"],
      },
      {
        id: "find-out",
        term: "find out",
        pron: "faind-ÁUT",
        meaning: "Descubrir o enterarse de algo que no sabías.",
        examples: [
          { kind: "daily", en: "I just found out that my best friend is moving to Canada." },
          { kind: "culture", en: "In the play, Joe's son finds out the truth about the broken parts." },
        ],
        match: ["\\b(find|finds|found|finding) (it |this |that |them |him |her )?out\\b"],
      },
      {
        id: "stand-for",
        term: "stand for",
        pron: "stand-FÓR",
        meaning: "Representar o significar algo, como una idea, un valor o unas siglas.",
        examples: [
          { kind: "daily", en: "What does “ASAP” stand for? — As soon as possible." },
          { kind: "culture", en: "For Tyler, the name Twenty One Pilots stands for a moral choice." },
        ],
        match: ["\\b(stand|stands|stood|standing) for\\b"],
      },
    ],
    media: {
      type: "Canción",
      title: "Stressed Out",
      artist: "Twenty One Pilots",
      year: 2015,
      why: "Habla de la nostalgia por la infancia: lo mismo que describiste como «viajar por tus recuerdos».",
      notice: [
        "En los versos, Tyler usa varias veces la estructura «used to» para hablar de lo que hacía de niño. Cuéntalas.",
        "En el coro dice que desea volver atrás en el tiempo, a los días buenos de antes.",
        "Escúchala una vez con la letra en inglés y otra sin ella. Fíjate cuántas palabras atrapas la segunda vez.",
      ],
      tip: {
        rule: "used to + verbo = algo que hacías antes y ya no.",
        example: "I used to watch cartoons every morning.",
        es: "Antes veía caricaturas todas las mañanas.",
      },
      query: "Twenty One Pilots Stressed Out",
    },
    challenge: {
      prompt: "Tell me about a song or movie that takes you back to your childhood. What did you use to do when you listened to it or watched it?",
      required: [
        { label: "used to", match: "\\bused to\\b" },
        { label: "takes me back", match: "\\b(takes?|took) me back\\b" },
      ],
      pickOne: true,
      bonus: "Cuenta una vez en que alguien «took the blame» por algo que hiciste tú.",
    },
  },

  // ───────────────────────────── DÍA 2 ─────────────────────────────
  {
    id: "d02",
    forYou: "Porque escuchas a Frank Sinatra",
    smalltalk: { en: "Funny thing: “My Way” started as a French song about a boring relationship.", es: "Lo curioso: «My Way» empezó como una canción francesa sobre una relación aburrida." },
    deeper: { label: "Comme d'habitude, la canción original", query: "Comme d'habitude" },
    level: "A2+",
    minutes: 15,
    kicker: "Música · Historia",
    title: "The French song that became “My Way”",
    hook: [
      "Many people think “My Way” is an American song. It isn't. In 1967, the French singer Claude François recorded “Comme d'habitude” — “As usual”. It was a sad song about a couple who are [[sick-of|sick of]] the same routine every day.",
      "A young Canadian songwriter, Paul Anka, heard it on holiday in France. He [[fall-in-love-with|fell in love with]] the melody, so he got the rights to it. Back in New York, he heard that Frank Sinatra wanted to [[call-it-quits|call it quits]] and leave music.",
      "One night, Anka [[stay-up|stayed up]] until 5 a.m. at his typewriter, imagining Sinatra looking back on his life. In a few hours, a song about a boring relationship [[turn-into|turned into]] a song about a man proud of every decision he made.",
      "Sinatra recorded it in 1969. [[the-rest-is-history|The rest is history]]: it became one of the most famous songs ever. Funny detail: according to his daughter Tina, Sinatra later got tired of singing it at every concert.",
    ],
    fact: "Paul Anka escribió la letra en inglés pensando en Sinatra. La melodía original es de Claude François y Jacques Revaux.",
    vault: [
      {
        id: "sick-of",
        term: "be sick of",
        pron: "bi-SIK-ov",
        meaning: "Estar harto de algo. No tiene nada que ver con estar enfermo.",
        examples: [
          { kind: "daily", en: "I'm sick of eating the same breakfast every day." },
          { kind: "culture", en: "The French song is about a couple who are sick of their routine." },
        ],
        match: ["\\b(am|is|are|was|were|be|been|'m|'re|'s|get|got) sick of\\b", "\\bsick of\\b"],
      },
      {
        id: "call-it-quits",
        term: "call it quits",
        pron: "col-it-KUÍTS",
        meaning: "Dejar algo definitivamente: retirarse, rendirse o terminar.",
        examples: [
          { kind: "daily", en: "After ten hours of work, we called it quits." },
          { kind: "culture", en: "Sinatra almost called it quits in 1971, but he came back two years later." },
        ],
        match: ["\\b(call|calls|called|calling) it quits\\b"],
      },
      {
        id: "turn-into",
        term: "turn into",
        pron: "tern-ÍN-tu",
        meaning: "Convertirse en algo diferente; transformarse.",
        examples: [
          { kind: "daily", en: "A quick coffee turned into a three-hour conversation." },
          { kind: "culture", en: "A sad French song turned into Sinatra's anthem." },
        ],
        match: ["\\b(turn|turns|turned|turning) into\\b"],
      },
      {
        id: "the-rest-is-history",
        term: "the rest is history",
        pron: "de-rest-is-JÍS-tori",
        meaning: "«Y lo demás es historia»: lo que pasó después ya lo conoce todo el mundo.",
        examples: [
          { kind: "daily", en: "We met at a party in 2015, and the rest is history." },
          { kind: "culture", en: "Sinatra recorded it in one night. The rest is history." },
        ],
        match: ["\\bthe rest is history\\b"],
      },
      {
        id: "fall-in-love-with",
        term: "fall in love (with)",
        pron: "fol-in-LÁV-wiz",
        meaning: "Enamorarse de alguien o de algo, como una ciudad, una canción o una idea.",
        examples: [
          { kind: "daily", en: "I fell in love with this city the first time I visited it." },
          { kind: "culture", en: "Paul Anka fell in love with a French melody on holiday." },
        ],
        match: ["\\b(fall|falls|fell|fallen|falling) in love( with)?\\b"],
      },
      {
        id: "stay-up",
        term: "stay up (late)",
        pron: "stei-ÁP",
        meaning: "Quedarse despierto hasta tarde en vez de irse a dormir.",
        examples: [
          { kind: "daily", en: "I stayed up all night watching my new favorite series." },
          { kind: "culture", en: "Paul Anka stayed up until 5 a.m. to finish the lyrics of “My Way”." },
        ],
        match: ["\\b(stay|stays|stayed|staying) up\\b"],
      },
    ],
    media: {
      type: "Canción (comparación)",
      title: "My Way",
      artist: "Frank Sinatra · y el original de Claude François",
      year: 1969,
      why: "Ya escuchas a Sinatra. Comparar la misma melodía con dos historias distintas entrena el oído y la cultura a la vez.",
      notice: [
        "Escucha primero «Comme d'habitude» (1967) y luego «My Way» (1969). Misma melodía, historia opuesta.",
        "En «My Way» casi todo está en pasado simple. Anota 5 verbos en pasado que reconozcas.",
        "Fíjate en cómo Sinatra alarga las vocales al final: así se trabaja la pronunciación de la «a» abierta.",
      ],
      tip: {
        rule: "Pasado simple irregular: do → did, make → made, see → saw, take → took.",
        example: "He made a decision and he did it his way.",
        es: "Tomó una decisión y lo hizo a su manera.",
      },
      query: "Frank Sinatra My Way 1969",
    },
    challenge: {
      prompt: "Is there something in your life you are sick of? Or something small that turned into something big? Tell me the story.",
      required: [
        { label: "sick of", match: "\\bsick of\\b" },
        { label: "turn into", match: "\\b(turn|turns|turned|turning) into\\b" },
      ],
      pickOne: true,
      bonus: "Termina tu historia con «…and the rest is history».",
    },
  },

  // ───────────────────────────── DÍA 3 ─────────────────────────────
  {
    id: "d03",
    forYou: "Porque escuchas a Kygo",
    smalltalk: { en: "Kygo learned to produce music from YouTube tutorials, and he ended up playing at the Olympics.", es: "Kygo aprendió a producir con tutoriales de YouTube y terminó tocando en los Juegos Olímpicos." },
    deeper: { label: "Tropical house, el género", query: "Tropical house" },
    level: "A2+",
    minutes: 15,
    kicker: "Música · Tecnología",
    title: "The bedroom producer who stole the show",
    hook: [
      "Kyrre Gørvell-Dahll [[grow-up|grew up]] in Bergen, Norway, and took piano lessons as a child. As a teenager, he started making music on a laptop with a small keyboard — and he learned production from YouTube tutorials.",
      "Later, he moved to Scotland to study business. But he spent more time on music than on economics. His remixes on SoundCloud and YouTube got millions of plays, so he decided to [[take-a-chance|take a chance]] and [[drop-out|drop out]] of university.",
      "Under the name Kygo, his music [[blow-up|blew up]]. His soft piano with tropical rhythms became a new style: tropical house. All those nights alone with his laptop finally [[pay-off|paid off]].",
      "In 2015 he released “Stole the Show”, and in 2016 he performed at the closing ceremony of the Rio Olympics. A kid from a bedroom in Norway [[steal-the-show|stole the show]] in front of the world.",
    ],
    fact: "La música de Kygo es uno de los ejemplos más conocidos del «tropical house», un estilo que creció en plataformas como SoundCloud antes que en la radio.",
    vault: [
      {
        id: "drop-out",
        term: "drop out (of)",
        pron: "drop-ÁUT",
        meaning: "Abandonar los estudios o un programa antes de terminarlo.",
        examples: [
          { kind: "daily", en: "She dropped out of college to start her own company." },
          { kind: "culture", en: "Kygo dropped out of university to focus on music." },
        ],
        match: ["\\b(drop|drops|dropped|dropping) out\\b"],
      },
      {
        id: "blow-up",
        term: "blow up",
        pron: "blou-ÁP",
        meaning: "Volverse muy famoso o viral muy rápido. También significa explotar.",
        examples: [
          { kind: "daily", en: "Her video blew up overnight — two million views!" },
          { kind: "culture", en: "Twenty One Pilots blew up with the album Blurryface." },
        ],
        match: ["\\b(blow|blows|blew|blown|blowing) up\\b"],
      },
      {
        id: "pay-off",
        term: "pay off",
        pron: "pei-ÓF",
        meaning: "Dar resultado: el esfuerzo valió la pena.",
        examples: [
          { kind: "daily", en: "All those early mornings at the gym paid off." },
          { kind: "culture", en: "Years of practice paid off when he played at the Olympics." },
        ],
        match: ["\\b(pay|pays|paid|paying) off\\b"],
      },
      {
        id: "steal-the-show",
        term: "steal the show",
        pron: "stil-de-SHÓU",
        meaning: "Robarse el show: ser lo más destacado, aunque no seas el protagonista.",
        examples: [
          { kind: "daily", en: "The dessert stole the show at dinner." },
          { kind: "culture", en: "In The Dark Knight, the Joker steals the show." },
        ],
        match: ["\\b(steal|steals|stole|stolen|stealing) the show\\b"],
      },
      {
        id: "grow-up",
        term: "grow up",
        pron: "grou-ÁP",
        meaning: "Crecer y criarse: pasar la infancia y la juventud en un lugar.",
        examples: [
          { kind: "daily", en: "I grew up in a small town near the mountains." },
          { kind: "culture", en: "Kygo grew up in Bergen, one of the rainiest cities in Europe." },
        ],
        match: ["\\b(grow|grows|grew|grown|growing) up\\b"],
      },
      {
        id: "take-a-chance",
        term: "take a chance",
        pron: "teik-a-CHÁNS",
        meaning: "Arriesgarse: intentar algo aunque no sabes si va a salir bien.",
        examples: [
          { kind: "daily", en: "I took a chance and applied for the job — and I got it!" },
          { kind: "culture", en: "ABBA's song “Take a Chance on Me” is about giving love a try." },
        ],
        match: ["\\b(take|takes|took|taken|taking) (a|the) chance\\b", "\\b(take|takes|took|taken|taking) chances\\b"],
      },
    ],
    media: {
      type: "Canción",
      title: "Stole the Show",
      artist: "Kygo ft. Parson James",
      year: 2015,
      why: "Está en tu lista. Hoy la vas a escuchar como una metáfora, no solo como una melodía.",
      notice: [
        "Toda la canción compara una relación que termina con el final de una obra de teatro: telón, luces y escenario.",
        "Busca las palabras de teatro que reconozcas: escríbelas aunque no las entiendas todas.",
        "La voz de Parson James viene del soul y el góspel. Nota cómo cambia de suave a potente en el coro.",
      ],
      tip: {
        rule: "Verbos irregulares de hoy: steal → stole → stolen · blow → blew → blown.",
        example: "Who stole the show at the party?",
        es: "¿Quién se robó el show en la fiesta?",
      },
      query: "Kygo Stole the Show Parson James",
    },
    challenge: {
      prompt: "Think of a moment when your effort paid off — at work, in sport, in a project. What happened? Who or what stole the show?",
      required: [
        { label: "pay off", match: "\\b(pay|pays|paid|paying) off\\b" },
        { label: "steal the show", match: "\\b(steal|steals|stole|stolen|stealing) the show\\b" },
      ],
      pickOne: true,
      bonus: "Usa también una palabra de los días anteriores, como «come up with» o «turn into».",
    },
  },

  // ───────────────────────────── DÍA 4 ─────────────────────────────
  {
    id: "d04",
    forYou: "Porque te apasiona el cine",
    smalltalk: { en: "Jaws is so scary because the shark kept breaking down, so Spielberg had to show less of it.", es: "Jaws da tanto miedo porque el tiburón se averiaba y Spielberg tuvo que mostrarlo menos." },
    deeper: { label: "Cómo se filmó Jaws", query: "Jaws (film)" },
    level: "B1−",
    minutes: 15,
    kicker: "Cine · Detrás de cámaras",
    title: "The shark that kept breaking down",
    hook: [
      "In 1974, a 27-year-old director called Steven Spielberg was shooting a film on the ocean near Martha's Vineyard, Massachusetts. The star of the movie was a mechanical shark, nicknamed “Bruce” by the crew.",
      "There was one big problem: Bruce kept [[break-down|breaking down]]. Salt water got into the machinery, and the shark often sank instead of swimming. The shoot went months over schedule and millions of dollars [[over-budget|over budget]], and many people in Hollywood expected a disaster.",
      "Spielberg had to [[make-the-most-of|make the most of]] the situation. Instead of showing the shark, he showed what the shark did: yellow barrels moving across the water, swimmers pulled under, and John Williams' simple, terrifying two-note music.",
      "[[behind-the-scenes|Behind the scenes]], it was chaos. On screen, it was genius. In the end, everything [[work-out|worked out]]: Jaws (1975) became the first summer blockbuster — and it proved that, in suspense, [[less-is-more|less is more]]: the less you see, the more you imagine.",
    ],
    fact: "Según el equipo, el tiburón se llamaba «Bruce» por el abogado de Spielberg. Jaws fue la primera película en superar los 100 millones de dólares en taquilla en Estados Unidos.",
    vault: [
      {
        id: "break-down",
        term: "break down",
        pron: "breik-DÁUN",
        meaning: "Dejar de funcionar (una máquina o un coche). Si es una persona, derrumbarse emocionalmente.",
        examples: [
          { kind: "daily", en: "My car broke down on the way to work." },
          { kind: "culture", en: "The mechanical shark broke down almost every day." },
        ],
        match: ["\\b(break|breaks|broke|broken|breaking) down\\b"],
      },
      {
        id: "make-the-most-of",
        term: "make the most of",
        pron: "meik-de-MÓUST-ov",
        meaning: "Aprovechar al máximo algo, sobre todo cuando la situación no es ideal.",
        examples: [
          { kind: "daily", en: "It was raining, so we made the most of it and watched three movies." },
          { kind: "culture", en: "Spielberg made the most of a broken shark." },
        ],
        match: ["\\b(make|makes|made|making) the most of\\b"],
      },
      {
        id: "behind-the-scenes",
        term: "behind the scenes",
        pron: "bi-JÁIND-de-SINS",
        meaning: "Detrás de cámaras; lo que pasa en secreto o sin que el público lo vea.",
        examples: [
          { kind: "daily", en: "Behind the scenes, restaurants are very stressful places." },
          { kind: "culture", en: "I love watching behind-the-scenes videos of my favorite films." },
        ],
        match: ["\\bbehind[- ]the[- ]scenes\\b"],
      },
      {
        id: "less-is-more",
        term: "less is more",
        pron: "les-is-MÓR",
        meaning: "Menos es más: la simplicidad suele ser más poderosa.",
        examples: [
          { kind: "daily", en: "When you decorate a small apartment, less is more." },
          { kind: "culture", en: "In horror movies, less is more — the unseen monster is the scariest." },
        ],
        match: ["\\bless is more\\b"],
      },
      {
        id: "over-budget",
        term: "(go) over budget",
        pron: "ou-ver-BÁ-yet",
        meaning: "Gastar más dinero del que se había planeado: pasarse del presupuesto.",
        examples: [
          { kind: "daily", en: "Our trip went over budget because the hotel was so expensive." },
          { kind: "culture", en: "Titanic went way over budget, but it became a huge hit." },
        ],
        match: ["\\bover[- ]budget\\b"],
      },
      {
        id: "work-out",
        term: "work out",
        pron: "uerk-ÁUT",
        meaning: "Salir bien o resolverse al final; también significa hacer ejercicio.",
        examples: [
          { kind: "daily", en: "I was nervous about the interview, but everything worked out." },
          { kind: "culture", en: "In most romantic comedies, things work out in the end." },
        ],
        match: ["\\b(work|works|worked|working) (it |things )?out\\b"],
      },
    ],
    media: {
      type: "Banda sonora + detrás de cámaras",
      title: "Main Title (Theme from Jaws)",
      artist: "John Williams",
      year: 1975,
      why: "Es la prueba de que dos notas pueden contar una historia completa. Cine, música e historia en un solo minuto.",
      notice: [
        "El tema empieza lento y se acelera: así nos dice que el tiburón se acerca sin mostrarlo.",
        "Después busca un video «behind the scenes» de Jaws y escucha cómo describen a Bruce, el tiburón mecánico.",
        "En esos videos, presta atención a «had to» (tuvieron que…): es muy común al contar problemas.",
      ],
      tip: {
        rule: "The + comparativo…, the + comparativo… = cuanto más…, más…",
        example: "The less you see, the more you imagine.",
        es: "Cuanto menos ves, más imaginas.",
      },
      query: "Jaws behind the scenes mechanical shark Bruce",
    },
    challenge: {
      prompt: "Tell me about a time something broke down or went wrong, and you had to make the most of the situation. What did you do instead?",
      required: [
        { label: "break down", match: "\\b(break|breaks|broke|broken|breaking) down\\b" },
        { label: "make the most of", match: "\\b(make|makes|made|making) the most of\\b" },
      ],
      pickOne: true,
      bonus: "Usa la estructura «The more…, the more…».",
    },
  },

  // ───────────────────────────── DÍA 5 ─────────────────────────────
  {
    id: "d05",
    forYou: "Porque te interesan el arte y la historia",
    smalltalk: { en: "Van Gogh actually thought The Starry Night was a failure.", es: "En realidad, Van Gogh pensaba que La noche estrellada era un fracaso." },
    deeper: { label: "The Starry Night, la pintura", query: "The Starry Night" },
    level: "B1−",
    minutes: 15,
    kicker: "Arte · Historia",
    title: "The night sky painted from memory",
    hook: [
      "In May 1889, Vincent van Gogh checked himself into an asylum in Saint-Rémy, in the south of France. A few months earlier, in Arles, he had suffered a terrible mental crisis. For years, he had [[struggle-with|struggled with]] his mental health.",
      "From the window of his room, he could see the hills and the sky before sunrise. But he wasn't allowed to paint in his bedroom, so he painted The Starry Night in his studio, partly from memory. The quiet village in the picture didn't exist exactly like that — he imagined it.",
      "Strangely, Van Gogh [[not-think-much-of|didn't think much of]] it. In a letter to a friend, he called it a failure. He [[fall-short|felt it fell short]] of what he wanted to express. He never really [[make-a-living|made a living]] from his art: in his lifetime, very few people bought his work.",
      "Today, The Starry Night hangs in the Museum of Modern Art in New York, and millions of people stop in front of it every year. When we [[look-back-on|look back on]] his story, it's clear that Van Gogh was [[ahead-of-his-time|ahead of his time]].",
    ],
    fact: "The Starry Night está en el MoMA de Nueva York desde 1941. Se suele decir que Van Gogh vendió solo un cuadro en vida: The Red Vineyard.",
    vault: [
      {
        id: "fall-short",
        term: "fall short (of)",
        pron: "fol-SHÓRT",
        meaning: "Quedarse corto: no llegar al nivel esperado.",
        examples: [
          { kind: "daily", en: "The new phone fell short of my expectations." },
          { kind: "culture", en: "Some critics say the sequel falls short of the original film." },
        ],
        match: ["\\b(fall|falls|fell|fallen|falling) short\\b"],
      },
      {
        id: "make-a-living",
        term: "make a living",
        pron: "meik-a-LÍ-ving",
        meaning: "Ganarse la vida: ganar suficiente dinero para vivir.",
        examples: [
          { kind: "daily", en: "It's hard to make a living as a musician." },
          { kind: "culture", en: "Van Gogh never made a living from his paintings." },
        ],
        match: ["\\b(make|makes|made|making) a living\\b"],
      },
      {
        id: "look-back-on",
        term: "look back on",
        pron: "luk-BAK-on",
        meaning: "Recordar o reflexionar sobre algo del pasado.",
        examples: [
          { kind: "daily", en: "When I look back on my school years, I smile." },
          { kind: "culture", en: "“My Way” is about a man looking back on his life." },
        ],
        match: ["\\b(look|looks|looked|looking) back on\\b", "\\b(look|looks|looked|looking) back\\b"],
      },
      {
        id: "ahead-of-his-time",
        term: "ahead of (one's) time",
        pron: "a-JÉD-ov-his-TÁIM",
        meaning: "Adelantado a su época: con ideas que el mundo entendió después.",
        examples: [
          { kind: "daily", en: "My grandmother was ahead of her time — she ran her own business in the 60s." },
          { kind: "culture", en: "Blade Runner was ahead of its time; people loved it years later." },
        ],
        match: ["\\bahead of (his|her|its|their|my|your|our|the) times?\\b"],
      },
      {
        id: "struggle-with",
        term: "struggle with",
        pron: "STRÁ-gol-wiz",
        meaning: "Tener muchas dificultades con algo o luchar contra un problema.",
        examples: [
          { kind: "daily", en: "I still struggle with English pronunciation." },
          { kind: "culture", en: "Many famous musicians have struggled with anxiety and depression." },
        ],
        match: ["\\b(struggle|struggles|struggled|struggling) with\\b"],
      },
      {
        id: "not-think-much-of",
        term: "not think much of",
        pron: "not-zink-MÁCH-ov",
        meaning: "No tener muy buena opinión de algo o de alguien.",
        examples: [
          { kind: "daily", en: "I didn't think much of the movie, but my friends loved it." },
          { kind: "culture", en: "In 1999, many critics didn't think much of Fight Club. Today it's a cult classic." },
        ],
        match: ["\\b(think|thinks|thought|thinking) (very )?much of\\b"],
      },
    ],
    media: {
      type: "Canción",
      title: "Vincent",
      artist: "Don McLean",
      year: 1971,
      why: "Una canción entera dedicada a Van Gogh: arte, historia y emoción en tres minutos.",
      notice: [
        "La canción le habla directamente a Vincent. Fíjate en cuántas veces escuchas «you».",
        "Busca las palabras de colores y pintura que reconozcas.",
        "Mírala con The Starry Night abierta en Google Arts & Culture, donde puedes hacer zoom a las pinceladas.",
      ],
      tip: {
        rule: "Past perfect: had + participio = algo que pasó ANTES de otro momento del pasado.",
        example: "He had suffered a crisis before he arrived in Saint-Rémy.",
        es: "Había sufrido una crisis antes de llegar a Saint-Rémy.",
      },
      query: "Don McLean Vincent Starry Starry Night",
    },
    challenge: {
      prompt: "Name an artist, director or musician you think was (or is) ahead of their time. Why? When you look back on their work, what stands out?",
      required: [
        { label: "ahead of … time", match: "\\bahead of (his|her|its|their|my|your|our|the) times?\\b" },
        { label: "look back on", match: "\\b(look|looks|looked|looking) back\\b" },
      ],
      pickOne: true,
      bonus: "Escribe una oración en past perfect (had + participio).",
    },
  },

  // ───────────────────────────── DÍA 6 ─────────────────────────────
  {
    id: "d06",
    forYou: "Porque te atraen la mitología y el lenguaje",
    smalltalk: { en: "Pandora never had a box. It was a jar, and the box came from a translation mistake.", es: "Pandora nunca tuvo una caja: era una vasija, y la caja salió de un error de traducción." },
    deeper: { label: "Pandora's box, el mito", query: "Pandora's box" },
    level: "B1−",
    minutes: 15,
    kicker: "Mitología · Lenguaje",
    title: "Pandora never had a box",
    hook: [
      "Everyone knows the expression “to open Pandora's box”: to start something that creates many problems. But [[it-turns-out|it turns out]] that, in the original Greek myth, there was no box at all.",
      "Around 700 BC, the poet Hesiod told the story of Pandora, the first woman, created by the gods. She received a large jar — a pithos — full of evils. When she opened it, sickness, work and suffering escaped into the world. Only one thing stayed inside: hope.",
      "So where did the box come from? In the 16th century, the Dutch scholar Erasmus translated the story into Latin and used the word pyxis, a small box. The jar got [[lost-in-translation|lost in translation]], and the mistake [[catch-on|caught on]] across Europe. Over the centuries, the box [[end-up|ended up]] in paintings, poems and our everyday language.",
      "It's a perfect irony: a story about an action that [[backfire|backfires]] was itself changed by a small error. Today, when we say someone “[[can-of-worms|opened a can of worms]]”, we're telling the same old story with a modern object.",
    ],
    fact: "En griego, «pithos» era una vasija enorme de barro donde se guardaban vino, aceite o granos. Algunas eran tan grandes que cabía una persona dentro.",
    vault: [
      {
        id: "it-turns-out",
        term: "it turns out (that)",
        pron: "it-ternz-ÁUT",
        meaning: "Resulta que…: para presentar un dato sorprendente o inesperado.",
        examples: [
          { kind: "daily", en: "I thought the restaurant was expensive, but it turns out it's cheap." },
          { kind: "culture", en: "It turns out that the band name comes from a 1947 play." },
        ],
        match: ["\\b(it|that) (turns|turned) out\\b", "\\bturns out\\b", "\\bturned out\\b"],
      },
      {
        id: "lost-in-translation",
        term: "lost in translation",
        pron: "lost-in-trans-LÉI-shon",
        meaning: "Algo que pierde su sentido original al traducirse o pasar de una persona a otra.",
        examples: [
          { kind: "daily", en: "My joke got lost in translation — nobody laughed." },
          { kind: "culture", en: "Song lyrics often get lost in translation." },
        ],
        match: ["\\blost in translation\\b"],
      },
      {
        id: "backfire",
        term: "backfire",
        pron: "BAK-faier",
        meaning: "Salir el tiro por la culata: un plan produce el efecto contrario al deseado.",
        examples: [
          { kind: "daily", en: "I tried to save time with a shortcut, but it backfired." },
          { kind: "culture", en: "In Breaking Bad, Walter's plans backfire again and again." },
        ],
        match: ["\\bbackfir(e|es|ed|ing)\\b"],
      },
      {
        id: "can-of-worms",
        term: "open a can of worms",
        pron: "ÓU-pen-a-kan-ov-UÉRMZ",
        meaning: "Destapar un problema complicado que genera muchos otros.",
        examples: [
          { kind: "daily", en: "Asking about his ex at dinner opened a can of worms." },
          { kind: "culture", en: "The detective's question opened a can of worms for the whole town." },
        ],
        match: ["\\bcan of worms\\b"],
      },
      {
        id: "catch-on",
        term: "catch on",
        pron: "kach-ÓN",
        meaning: "Ponerse de moda o volverse popular entre mucha gente.",
        examples: [
          { kind: "daily", en: "At first nobody used the app, but it caught on very quickly." },
          { kind: "culture", en: "The word “selfie” caught on around 2013." },
        ],
        match: ["\\b(catch|catches|caught|catching) on\\b"],
      },
      {
        id: "end-up",
        term: "end up",
        pron: "end-ÁP",
        meaning: "Terminar haciendo algo o en algún lugar, muchas veces sin haberlo planeado.",
        examples: [
          { kind: "daily", en: "We wanted to go out, but we ended up staying at home." },
          { kind: "culture", en: "Kygo started with YouTube tutorials and ended up playing at the Olympics." },
        ],
        match: ["\\b(end|ends|ended|ending) up\\b"],
      },
    ],
    media: {
      type: "Película (escena)",
      title: "Lost in Translation",
      artist: "Sofia Coppola · con Bill Murray",
      year: 2003,
      why: "El título es justo la expresión de hoy. Además, es cine de autor sobre la soledad y la cultura.",
      notice: [
        "Busca la escena del anuncio de whisky: el director habla mucho en japonés y la intérprete traduce solo unas pocas palabras.",
        "Mira la cara de Bill Murray: así se ve algo «lost in translation».",
        "Ponla con subtítulos en inglés, no en español.",
      ],
      tip: {
        rule: "It turns out (that) + oración = resulta que…",
        example: "It turns out that Pandora had a jar, not a box.",
        es: "Resulta que Pandora tenía una vasija, no una caja.",
      },
      query: "Lost in Translation Suntory commercial scene",
    },
    challenge: {
      prompt: "Tell me about a plan that backfired, or a misunderstanding that got lost in translation. What happened in the end?",
      required: [
        { label: "backfire", match: "\\bbackfir(e|es|ed|ing)\\b" },
        { label: "it turns out / turned out", match: "\\bturn(s|ed)? out\\b" },
      ],
      pickOne: true,
      bonus: "Usa «lost in translation» o «a can of worms» en una oración propia.",
    },
  },

  // ───────────────────────────── DÍA 7 ─────────────────────────────
  {
    id: "d07",
    forYou: "Porque te interesa lo que nos conforma como sociedad",
    smalltalk: { en: "Without the Rosetta Stone, we might still be unable to read hieroglyphs.", es: "Sin la Piedra de Rosetta, quizá todavía no podríamos leer los jeroglíficos." },
    deeper: { label: "Jean-François Champollion", query: "Jean-François Champollion" },
    level: "B1",
    minutes: 15,
    kicker: "Historia · Lenguaje",
    title: "The stone that taught us to read the pharaohs",
    hook: [
      "For more than a thousand years, nobody could read Egyptian hieroglyphs. Temples, tombs and monuments were covered with messages that no living person understood.",
      "In 1799, during Napoleon's campaign in Egypt, French soldiers rebuilding a fort near the town of Rashid — Rosetta — [[come-across|came across]] a broken slab of dark stone. It was covered with the same official decree, written in three scripts: hieroglyphs, Demotic, and ancient Greek. Scholars could read Greek, so they realised the stone might [[hold-the-key|hold the key]] to the other two.",
      "Even so, it took more than twenty years to [[crack-the-code|crack the code]]. The English scientist Thomas Young [[make-progress|made important progress]], but it was the young French linguist Jean-François Champollion who finally [[figure-out|figured out]] how the system worked: some signs represented sounds, and others represented ideas.",
      "In 1822, Champollion announced his discovery. According to the famous story, he ran to his brother's office, shouted “I've got it!” — and fainted. He had spent years [[pore-over|poring over]] copies of the stone. Since 1802, the Rosetta Stone has been in the British Museum in London, where it is one of the most visited objects.",
    ],
    fact: "Hoy «a Rosetta Stone» se usa en inglés para hablar de cualquier cosa que da la clave para entender algo difícil.",
    vault: [
      {
        id: "hold-the-key",
        term: "hold the key (to)",
        pron: "jould-de-KÍ",
        meaning: "Tener la clave para entender o resolver algo.",
        examples: [
          { kind: "daily", en: "Sleep holds the key to a better mood." },
          { kind: "culture", en: "In the movie, an old map holds the key to the treasure." },
        ],
        match: ["\\b(hold|holds|held|holding) the key\\b"],
      },
      {
        id: "crack-the-code",
        term: "crack the code",
        pron: "krak-de-KÓUD",
        meaning: "Descifrar un código o, en sentido figurado, descubrir el secreto de algo.",
        examples: [
          { kind: "daily", en: "I finally cracked the code of making good pasta." },
          { kind: "culture", en: "In The Imitation Game, Alan Turing's team cracks the Enigma code." },
        ],
        match: ["\\b(crack|cracks|cracked|cracking) the code\\b"],
      },
      {
        id: "figure-out",
        term: "figure out",
        pron: "FÍ-guiur-ÁUT",
        meaning: "Entender o resolver algo después de pensarlo. Es de las expresiones más usadas por nativos.",
        examples: [
          { kind: "daily", en: "I can't figure out how this app works." },
          { kind: "culture", en: "Sherlock figures out who the killer is in the last scene." },
        ],
        match: ["\\b(figure|figures|figured|figuring) (it |this |that |them |him |her )?out\\b"],
      },
      {
        id: "pore-over",
        term: "pore over",
        pron: "por-ÓU-ver",
        meaning: "Estudiar algo con mucho detalle y concentración durante bastante tiempo.",
        examples: [
          { kind: "daily", en: "She pored over the contract before signing it." },
          { kind: "culture", en: "Fans pored over every frame of the trailer looking for clues." },
        ],
        match: ["\\b(pore|pores|pored|poring) over\\b"],
      },
      {
        id: "come-across",
        term: "come across",
        pron: "kam-a-KRÓS",
        meaning: "Encontrar algo o a alguien por casualidad, sin estar buscándolo.",
        examples: [
          { kind: "daily", en: "I came across an old photo of my parents in a drawer." },
          { kind: "culture", en: "A lot of people come across new music through TikTok videos." },
        ],
        match: ["\\b(come|comes|came|coming) across\\b"],
      },
      {
        id: "make-progress",
        term: "make progress",
        pron: "meik-PRÓ-gres",
        meaning: "Avanzar o mejorar poco a poco en algo.",
        examples: [
          { kind: "daily", en: "I'm making good progress with my English this year." },
          { kind: "culture", en: "In Rocky, the training scenes show him making progress day by day." },
        ],
        match: ["\\b(make|makes|made|making) (\\w+ ){0,2}progress\\b"],
      },
    ],
    media: {
      type: "Podcast",
      title: "A History of the World in 100 Objects — Rosetta Stone",
      artist: "BBC Radio 4 · Neil MacGregor",
      year: 2010,
      why: "Episodios de unos 15 minutos sobre objetos que cuentan la historia de la humanidad. Ideal para tu tiempo diario y tu curiosidad.",
      notice: [
        "Busca el episodio del Rosetta Stone. Es inglés británico, claro y pausado.",
        "Anota cuántas veces escuchas verbos en pasiva: «was found», «was written».",
        "Primera escucha: solo la idea general. Segunda escucha: intenta atrapar 3 palabras nuevas.",
      ],
      tip: {
        rule: "Voz pasiva: was/were + participio. Lo importante es la acción, no quién la hizo.",
        example: "The stone was found in 1799 and the code was cracked in 1822.",
        es: "La piedra fue encontrada en 1799 y el código fue descifrado en 1822.",
      },
      query: "BBC A History of the World in 100 Objects Rosetta Stone",
    },
    challenge: {
      prompt: "What is something you finally figured out after a long time — a skill, a person, a problem? What held the key? Tell me the story in 4–6 sentences.",
      required: [
        { label: "figure out", match: "\\b(figure|figures|figured|figuring)\\b.*\\bout\\b" },
        { label: "hold the key", match: "\\b(hold|holds|held|holding) the key\\b" },
      ],
      pickOne: true,
      bonus: "Incluye una oración en voz pasiva (was/were + participio) y una palabra de la semana pasada.",
    },
  },
];

export const LEVELS = ["A2", "A2+", "B1−", "B1", "B1+", "B2−", "B2", "B2+", "C1"];
