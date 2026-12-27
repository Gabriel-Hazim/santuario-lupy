/* Base de datos curada y verificada — LUTFIA · Santuario Fractal */
(function (window) {
  'use strict';

  const LETTER = {
    salutation: 'Tía Lupy (Lutfia):',
    paragraphs: [
      'Sé que no hablamos todos los días, pero quiero que sepas algo que llevo siempre en el corazón: te quiero muchísimo y te admiro más de lo que imaginas.',
      'Admiro esa fuerza incansable con la que sales cada día a darlo todo en cada entrega, tu energía siempre positiva, tus ganas de aprender, emprender y nunca quedarte quieta, y lo hermoso que es verte caminar tan de la mano de Dios.',
      'Como tú siempre nos sorprendes con tus detalles y tu creatividad, quise ir un paso más allá y programar este santuario vivo solo para ti: un espacio donde se unen la geometría sagrada, los fractales en movimiento, la música armónica y la Palabra de Dios.',
      'Está pensado para acompañarte en tus rutas de Amazon, regalarte un respiro de paz cuando el día pese, guardar tus ideas de emprendimiento y recordarte siempre lo valiosa y querida que eres.',
      'Que Dios multiplique tus fuerzas, guarde cada kilómetro que recorres, abra puertas en cada proyecto que sueñas y nunca permita que se apague esa luz tan bonita que llevas dentro.'
    ],
    closing: 'Con todo mi cariño,',
    signature: 'tu sobrino Gabriel.'
  };

  const NEPHEW_HUGS = [
    {
      title: 'Cuando el día se sienta largo',
      message: 'Tía Lupy, respira hondo y suelta los hombros por cinco segundos. Has sacado adelante días mil veces más difíciles y sigues brillando. Te mando un abrazo enorme desde aquí.'
    },
    {
      title: 'Tu nombre significa Gracia',
      message: 'Lutfia habla de bondad, delicadeza y gracia. Cada vez que sientas que nadie nota tu esfuerzo, recuerda que Dios ve todo y que tu sobrino está orgulloso de la mujer guerrera que eres.'
    },
    {
      title: 'Para tu próxima gran idea',
      message: 'Me encanta tu mente activa y tus ganas de emprender con IA. Nunca pienses que es tarde para aprender algo nuevo: tienes la energía y el corazón para construir lo que te propongas.'
    },
    {
      title: 'Si vas manejando entre entregas',
      message: 'Cada paquete que entregas también lleva el ejemplo de tu disciplina. Maneja tranquila, hidrátate, sonríe un segundo y recuerda que en casa hay gente que te quiere y ora por tu camino.'
    },
    {
      title: 'Gracias por tus detalles',
      message: 'Tus canciones y detalles siempre se sienten hechos con el corazón. Este santuario es mi forma de devolverte un poquito de esa alegría y demostrarte que sí te tengo muy presente.'
    },
    {
      title: 'Una promesa para hoy',
      message: 'No tienes que cargar el mundo sola. Haz lo tuyo con amor, deja lo imposible en manos de Dios y celebra cada pequeña victoria de hoy. ¡Te quiero muchísimo, Tía Lupy!'
    }
  ];

  const FRACTALS = [
    {
      id: 'shader_kaleido',
      name: 'Infinito GPU',
      subtitle: 'Caleidoscopio Julia WebGL en vivo',
      math: 'z → z² + c · Simetría 8-fold'
    },
    {
      id: 'shader_nebula',
      name: 'Nebulosa Áurea',
      subtitle: 'Campos FBM cósmicos en GPU',
      math: 'Domain Warping · Espiral φ'
    },
    {
      id: 'flower_of_life',
      name: 'Flor de la Vida',
      subtitle: '19 círculos + Cubo de Metatrón + FFT',
      math: 'Simetría hexagonal sagrada'
    },
    {
      id: 'fractal_tree',
      name: 'Árbol Fractal',
      subtitle: 'Ramas vivas que florecen con el sonido',
      math: 'Recursión áurea · r = 0.72'
    },
    {
      id: 'golden_spiral',
      name: 'Espiral LUTFIA',
      subtitle: 'Filotaxis Fibonacci + constelación de tu nombre',
      math: 'θ = n · 137.5077° (Ángulo áureo)'
    },
    {
      id: 'sacred_rose',
      name: 'Rosetón Sagrado',
      subtitle: 'Rosa de Maurer + armonógrafo luminoso',
      math: 'r = sin(nθ) · Curva armónica'
    }
  ];

  const MOODS = [
    {
      id: 'ruta',
      label: 'En Ruta',
      icon: '🚐',
      fractal: 'golden_spiral',
      soundscape: 0,
      accent: '#E7C26B',
      accentSoft: 'rgba(231, 194, 107, 0.18)',
      rgbA: [0.91, 0.76, 0.42],
      rgbB: [0.24, 0.56, 0.78],
      rgbC: [0.97, 0.90, 0.69],
      tagline: 'Protección, calma y fuerza en cada entrega'
    },
    {
      id: 'emprende',
      label: 'Emprendiendo',
      icon: '✨',
      fractal: 'shader_kaleido',
      soundscape: 1,
      accent: '#7CE0C3',
      accentSoft: 'rgba(124, 224, 195, 0.16)',
      rgbA: [0.32, 0.85, 0.68],
      rgbB: [0.91, 0.76, 0.42],
      rgbC: [0.80, 0.98, 0.91],
      tagline: 'Creatividad, visión y pasos valientes con Dios'
    },
    {
      id: 'paz',
      label: 'Necesito Paz',
      icon: '🕊',
      fractal: 'flower_of_life',
      soundscape: 2,
      accent: '#88C8F5',
      accentSoft: 'rgba(136, 200, 245, 0.16)',
      rgbA: [0.46, 0.76, 0.96],
      rgbB: [0.68, 0.60, 0.94],
      rgbC: [0.95, 0.93, 0.86],
      tagline: 'Silencio, consuelo y descanso para tu alma'
    },
    {
      id: 'gratitud',
      label: 'Agradecida',
      icon: '🌸',
      fractal: 'sacred_rose',
      soundscape: 3,
      accent: '#F0A8BE',
      accentSoft: 'rgba(240, 168, 190, 0.16)',
      rgbA: [0.94, 0.65, 0.75],
      rgbB: [0.95, 0.80, 0.48],
      rgbC: [0.99, 0.87, 0.92],
      tagline: 'Celebrando las bendiciones grandes y pequeñas'
    },
    {
      id: 'direccion',
      label: 'Dirección',
      icon: '🧭',
      fractal: 'shader_nebula',
      soundscape: 2,
      accent: '#B9A4F8',
      accentSoft: 'rgba(185, 164, 248, 0.17)',
      rgbA: [0.68, 0.56, 0.96],
      rgbB: [0.35, 0.80, 0.88],
      rgbC: [0.94, 0.80, 0.48],
      tagline: 'Sabiduría celestial para tomar buenas decisiones'
    },
    {
      id: 'energia',
      label: 'Energía 100%',
      icon: '🔥',
      fractal: 'fractal_tree',
      soundscape: 1,
      accent: '#F6B26B',
      accentSoft: 'rgba(246, 178, 107, 0.18)',
      rgbA: [0.96, 0.66, 0.34],
      rgbB: [0.94, 0.38, 0.48],
      rgbC: [0.98, 0.90, 0.64],
      tagline: 'Gozo, vigor y entusiasmo imparable hoy'
    }
  ];

  /* 4 paisajes armonicos generativos (ratios sobre nota base recalculada por 432/528/440 Hz) */
  const SOUNDSCAPES = [
    {
      id: 'aurora',
      name: 'Aurora en Ruta',
      desc: 'Cálido y sereno para empezar el día',
      rootMidi: 48, // C3
      chords: [
        [0, 7, 11, 14],   // Cmaj9
        [-3, 4, 7, 14],   // Am11 abierto (sin 3a menor en bajo)
        [-7, 0, 4, 11],   // Fmaj7
        [-5, 2, 7, 11]    // Gmaj7(9) abierto en Do
      ],
      arp: [12, 16, 19, 23, 24, 26, 28],
      chordSec: 8.5,
      arpMs: 1450
    },
    {
      id: 'crea',
      name: 'Taller de Luz',
      desc: 'Inspirador para idear y emprender',
      rootMidi: 50, // D3
      chords: [
        [0, 7, 11, 14],   // Dmaj9
        [-2, 5, 9, 12],   // Cmaj13/C sus feel
        [-5, 2, 5, 9],    // Am11/A modal
        [-7, 0, 7, 11]    // Gmaj9
      ],
      arp: [12, 14, 19, 21, 24, 26, 31],
      chordSec: 7.5,
      arpMs: 1180
    },
    {
      id: 'paz',
      name: 'Santuario de Paz',
      desc: 'Profundo y suave para orar y respirar',
      rootMidi: 45, // A2
      chords: [
        [0, 7, 10, 14],   // Am9
        [-4, 3, 7, 10],   // Fmaj7#11/F modal
        [-9, -2, 3, 7],   // Cmaj9 abierto
        [-2, 5, 10, 14]   // G9sus4
      ],
      arp: [12, 15, 19, 22, 24, 27],
      chordSec: 10.5,
      arpMs: 1900
    },
    {
      id: 'gracia',
      name: 'Jardín de Gracia',
      desc: 'Luminoso y agradecido al atardecer',
      rootMidi: 53, // F3
      chords: [
        [0, 7, 11, 14],   // Fmaj9
        [2, 9, 12, 16],   // Gm9
        [-3, 4, 7, 11],   // Dm9 abierto
        [-5, 2, 7, 12]    // Csus2/C9 abierto
      ],
      arp: [12, 16, 19, 21, 24, 28],
      chordSec: 8.8,
      arpMs: 1550
    }
  ];

  /* 60 versiculos biblicos reales y verificados (10 por cada estado de animo, RV1960 / redaccion fiel) */
  const VERSES = [
    // --- EN RUTA (10) ---
    {
      id: 'r1', mood: 'ruta', ref: 'Salmo 121:8',
      text: 'Jehová guardará tu salida y tu entrada desde ahora y para siempre.',
      application: 'Cada vez que enciendas el vehículo hoy, entrega tu primera y tu última parada en Sus manos.',
      prayer: 'Señor, guarda cada kilómetro que recorro hoy y llévame siempre con bien a casa. Amén.',
      petalNote: 'Dios va delante de ti'
    },
    {
      id: 'r2', mood: 'ruta', ref: 'Josué 1:9',
      text: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.',
      application: 'No hay ruta difícil ni jornada pesada que camines sola; Su presencia va contigo.',
      prayer: 'Padre, renueva mi valentía y recuérdame que nunca estoy sola en el camino. Amén.',
      petalNote: 'Esfuérzate y sé valiente'
    },
    {
      id: 'r3', mood: 'ruta', ref: 'Isaías 40:31',
      text: 'Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.',
      application: 'Cuando el cansancio toque la puerta a mitad del turno, toma un minuto para respirar y recibir nuevas fuerzas.',
      prayer: 'Dios mío, cambia mi cansancio por fuerza fresca y serenidad en este día. Amén.',
      petalNote: 'Nuevas fuerzas hoy'
    },
    {
      id: 'r4', mood: 'ruta', ref: 'Salmo 91:11',
      text: 'Pues a sus ángeles mandará acerca de ti, que te guarden en todos tus caminos.',
      application: 'Viaja con el corazón tranquilo sabiendo que Dios protege cada cruce y cada entrega.',
      prayer: 'Señor, pon tus ángeles alrededor de mi vehículo y de mi familia hoy. Amén.',
      petalNote: 'Rodeada de protección'
    },
    {
      id: 'r5', mood: 'ruta', ref: 'Éxodo 33:14',
      text: 'Y él dijo: Mi presencia irá contigo, y te daré descanso.',
      application: 'El verdadero descanso empieza en el corazón, incluso en medio del movimiento diario.',
      prayer: 'Gracias, Señor, porque tu presencia transforma mi jornada en un lugar de paz. Amén.',
      petalNote: 'Su presencia te acompaña'
    },
    {
      id: 'r6', mood: 'ruta', ref: 'Salmo 23:1-3',
      text: 'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará. Confortará mi alma; me guiará por sendas de justicia por amor de su nombre.',
      application: 'Aunque el reloj corra rápido, Él guía tu paso con sabiduría y cuida tu provisión.',
      prayer: 'Buen Pastor, guía mi ritmo hoy y conforta mi alma en cada parada. Amén.',
      petalNote: 'Nada te faltará'
    },
    {
      id: 'r7', mood: 'ruta', ref: 'Proverbios 3:24',
      text: 'Cuando te acuestes, no tendrás temor, sino que te acostarás, y tu sueño será grato.',
      application: 'Al terminar tus entregas, suelta las preocupaciones: cumpliste con amor y mereces descansar en paz.',
      prayer: 'Padre, gracias por un día cumplido; regálame un sueño profundo y reparador. Amén.',
      petalNote: 'Descanso merecido'
    },
    {
      id: 'r8', mood: 'ruta', ref: 'Colosenses 3:23',
      text: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.',
      application: 'Tu entrega y dedicación en cada paquete hablan del amor y la excelencia que llevas dentro.',
      prayer: 'Señor, que cada cosa que haga hoy refleje tu amor y tu luz. Amén.',
      petalNote: 'Tu entrega brilla'
    },
    {
      id: 'r9', mood: 'ruta', ref: 'Isaías 41:10',
      text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.',
      application: 'Cuando aparezca un imprevisto en la ruta, confía en que Él ya tiene preparada una salida.',
      prayer: 'Dios fiel, sostén mi ánimo y dame calma ante cualquier imprevisto. Amén.',
      petalNote: 'Sostenida por Dios'
    },
    {
      id: 'r10', mood: 'ruta', ref: 'Salmo 121:1-2',
      text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro? Mi socorro viene de Jehová, que hizo los cielos y la tierra.',
      application: 'Mira al cielo unos segundos entre entregas y recuerda que el Creador del universo te respalda.',
      prayer: 'Señor, mi ayuda y mi alegría vienen de Ti hoy y siempre. Amén.',
      petalNote: 'Mi ayuda viene del cielo'
    },

    // --- EMPRENDIENDO (10) ---
    {
      id: 'e1', mood: 'emprende', ref: 'Proverbios 16:3',
      text: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.',
      application: 'Antes de lanzar una idea nueva, preséntala a Dios y da el primer paso pequeño hoy mismo.',
      prayer: 'Señor, ordena mis ideas y bendice las obras de mis manos. Amén.',
      petalNote: 'Tus obras serán firmes'
    },
    {
      id: 'e2', mood: 'emprende', ref: 'Proverbios 31:16-17',
      text: 'Considera la heredad, y la compra, y planta viña del fruto de sus manos. Ciñe de fuerza sus lomos, y esfuerza sus brazos.',
      application: 'La Biblia celebra a la mujer visionaria, activa y emprendedora. ¡Esa descripción te queda perfecta, Tía Lupy!',
      prayer: 'Padre, dame visión clara, sabiduría financiera y fuerza para seguir creando. Amén.',
      petalNote: 'Mujer visionaria y fuerte'
    },
    {
      id: 'e3', mood: 'emprende', ref: 'Deuteronomio 28:12',
      text: 'Te abrirá Jehová su buen tesoro, el cielo, para enviar la lluvia a tu tierra en su tiempo, y para bendecir toda obra de tus manos. Y prestarás a muchas naciones, y tú no pedirás prestado.',
      application: 'La disciplina unida a la fe convierte proyectos sencillos en grandes cosechas.',
      prayer: 'Dios, multiplica el fruto de cada esfuerzo y cada aprendizaje nuevo que inicio. Amén.',
      petalNote: 'Bendición en tus manos'
    },
    {
      id: 'e4', mood: 'emprende', ref: 'Zacarías 4:10',
      text: 'Porque los que menospreciaron el día de las pequeñeces se alegrarán…',
      application: 'No subestimes un primer prototipo, un primer video o un primer cliente: todo lo grande comienza pequeño.',
      prayer: 'Señor, enséñame a valorar y disfrutar cada paso pequeño hacia mi meta. Amén.',
      petalNote: 'Grandes inicios pequeños'
    },
    {
      id: 'e5', mood: 'emprende', ref: 'Proverbios 22:29',
      text: '¿Has visto hombre solícito en su trabajo? Delante de los reyes estará; no estará delante de los de baja condición.',
      application: 'Tu constancia aprendiendo herramientas nuevas te abre puertas que aún ni imaginas.',
      prayer: 'Señor, dame excelencia y perseverancia en todo lo que emprendo. Amén.',
      petalNote: 'La excelencia abre puertas'
    },
    {
      id: 'e6', mood: 'emprende', ref: 'Gálatas 6:9',
      text: 'No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.',
      application: 'Cada semilla de conocimiento y servicio que siembras hoy dará fruto en su tiempo exacto.',
      prayer: 'Padre, dame paciencia y constancia para no rendirme antes de la cosecha. Amén.',
      petalNote: 'A su tiempo cosecharás'
    },
    {
      id: 'e7', mood: 'emprende', ref: 'Eclesiastés 11:4',
      text: 'El que al viento observa, no sembrará; y el que mira a las nubes, no segará.',
      application: 'No esperes el momento perfecto para probar tu idea: aprende caminando, como siempre lo haces.',
      prayer: 'Señor, líbrame de la duda y dame valor para sembrar hoy con fe. Amén.',
      petalNote: 'Acción con fe'
    },
    {
      id: 'e8', mood: 'emprende', ref: 'Salmo 90:17',
      text: 'Sea la luz de Jehová nuestro Dios sobre nosotros, y la obra de nuestras manos confirma sobre nosotros; sí, la obra de nuestras manos confirma.',
      application: 'Pide que la luz de Dios distinga tus proyectos con calidez, honestidad y valor real.',
      prayer: 'Dios de luz, confirma y prospera el trabajo de mis manos para bien. Amén.',
      petalNote: 'Luz sobre tus proyectos'
    },
    {
      id: 'e9', mood: 'emprende', ref: 'Jeremías 29:11',
      text: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.',
      application: 'Tu futuro está lleno de propósito y oportunidades frescas; sigue soñando en grande.',
      prayer: 'Gracias, Padre, porque tus planes para mi vida son buenos y llenos de esperanza. Amén.',
      petalNote: 'Futuro lleno de propósito'
    },
    {
      id: 'e10', mood: 'emprende', ref: 'Proverbios 14:23',
      text: 'En toda labor hay fruto; mas las vanas palabras de los labios empobrecen.',
      application: 'Anota una idea hoy y conviértela en una acción concreta de 15 minutos antes de dormir.',
      prayer: 'Señor, guíame a ser constante, práctica y agradecida en cada meta. Amén.',
      petalNote: 'Toda labor da fruto'
    },

    // --- NECESITO PAZ (10) ---
    {
      id: 'p1', mood: 'paz', ref: 'Juan 14:27',
      text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.',
      application: 'Respira despacio: Su paz no depende del tráfico, del clima ni de las prisas del día.',
      prayer: 'Jesús, llena mi corazón con tu paz profunda ahora mismo. Amén.',
      petalNote: 'Mi paz te doy'
    },
    {
      id: 'p2', mood: 'paz', ref: 'Filipenses 4:6-7',
      text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.',
      application: 'Cambia cada pensamiento que te inquieta por una oración breve y una palabra de gratitud.',
      prayer: 'Señor, te entrego esta carga y recibo tu paz que sobrepasa todo entendimiento. Amén.',
      petalNote: 'Paz que guarda el corazón'
    },
    {
      id: 'p3', mood: 'paz', ref: 'Mateo 11:28',
      text: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.',
      application: 'No tienes que aparentar que nunca te cansas; ven a Él tal como estás y recarga tu alma.',
      prayer: 'Jesús, descanso hoy en tu amor y dejo en tus manos lo que me pesa. Amén.',
      petalNote: 'Ven y descansa'
    },
    {
      id: 'p4', mood: 'paz', ref: 'Salmo 46:10',
      text: 'Estad quietos, y conoced que yo soy Dios; seré exaltado entre las naciones; enaltecido seré en la tierra.',
      application: 'Un solo minuto de quietud junto a Él pone en orden todo lo que parecía desordenado.',
      prayer: 'Padre, serena mi mente y recuérdame que Tú tienes el control. Amén.',
      petalNote: 'Quietud en Su amor'
    },
    {
      id: 'p5', mood: 'paz', ref: 'Isaías 26:3',
      text: 'Tú guardarás en completa paz a aquel cuyo pensamiento en ti persevera; porque en ti ha confiado.',
      application: 'Ancla tu mente en la bondad de Dios y verás cómo vuelve la calma.',
      prayer: 'Señor, guarda mis pensamientos en perfecta paz hoy. Amén.',
      petalNote: 'Completa paz interior'
    },
    {
      id: 'p6', mood: 'paz', ref: '1 Pedro 5:7',
      text: 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.',
      application: 'Dios se preocupa por tus detalles más pequeños con ternura de Padre.',
      prayer: 'Señor, suelto toda preocupación porque sé que cuidas de mí. Amén.',
      petalNote: 'Él cuida de ti'
    },
    {
      id: 'p7', mood: 'paz', ref: 'Salmo 4:8',
      text: 'En paz me acostaré, y asimismo dormiré; porque solo tú, Jehová, me haces vivir confiado.',
      application: 'Antes de dormir, agradece tres cosas bonitas del día y descansa con el corazón liviano.',
      prayer: 'Padre, cobija mi descanso y renueva mi cuerpo y mi espíritu. Amén.',
      petalNote: 'Confianza y calma'
    },
    {
      id: 'p8', mood: 'paz', ref: 'Salmo 34:18',
      text: 'Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.',
      application: 'Incluso en los días silenciosos o nostálgicos, Su cercanía es real y te abraza.',
      prayer: 'Señor, gracias por estar tan cerca de mí cuando más te necesito. Amén.',
      petalNote: 'Dios está cerca'
    },
    {
      id: 'p9', mood: 'paz', ref: 'Romanos 15:13',
      text: 'Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo.',
      application: 'La esperanza verdadera siempre trae un respiro nuevo y una sonrisa sincera.',
      prayer: 'Dios de esperanza, llena mi casa y mi camino de gozo y paz. Amén.',
      petalNote: 'Abunda en esperanza'
    },
    {
      id: 'p10', mood: 'paz', ref: 'Salmo 29:11',
      text: 'Jehová dará poder a su pueblo; Jehová bendecirá a su pueblo con paz.',
      application: 'Su fuerza y Su paz van siempre de la mano: firmeza por fuera y calma por dentro.',
      prayer: 'Señor, fortalece mi vida y séllala con tu paz. Amén.',
      petalNote: 'Fuerza y serenidad'
    },

    // --- AGRADECIDA (10) ---
    {
      id: 'g1', mood: 'gratitud', ref: 'Salmo 118:24',
      text: 'Este es el día que hizo Jehová; nos gozaremos y alegraremos en él.',
      application: 'Cada amanecer es un regalo nuevo que merece celebrarse con tu hermosa energía positiva.',
      prayer: 'Gracias, Dios, por este regalo de vida y por cada alegría de hoy. Amén.',
      petalNote: 'Hoy es un regalo'
    },
    {
      id: 'g2', mood: 'gratitud', ref: '1 Tesalonicenses 5:18',
      text: 'Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús.',
      application: 'La gratitud es un imán de luz: multiplica lo bueno y suaviza los retos.',
      prayer: 'Señor, te doy gracias en todo momento por tu fidelidad constante. Amén.',
      petalNote: 'Corazón agradecido'
    },
    {
      id: 'g3', mood: 'gratitud', ref: 'Salmo 103:2',
      text: 'Bendice, alma mía, a Jehová, y no olvides ninguno de sus beneficios.',
      application: 'Haz una pausa para contar tres bendiciones que hoy tienes y antes soñabas.',
      prayer: 'Alma mía, alaba a Dios por su salud, su amor y su cuidado diario. Amén.',
      petalNote: 'Cuenta tus bendiciones'
    },
    {
      id: 'g4', mood: 'gratitud', ref: 'Santiago 1:17',
      text: 'Toda buena dádiva y todo don perfecto desciende de lo alto, del Padre de las luces, en el cual no hay mudanza, ni sombra de variación.',
      application: 'Los talentos, la familia y los instantes de risa vienen como regalos del cielo.',
      prayer: 'Padre de las luces, gracias por rodearme de dones buenos y personas que amo. Amén.',
      petalNote: 'Dones desde lo alto'
    },
    {
      id: 'g5', mood: 'gratitud', ref: 'Lamentaciones 3:22-23',
      text: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.',
      application: 'Cada mañana se estrena una página limpia llena de gracia y nuevas oportunidades.',
      prayer: 'Gracias, Señor, porque tu misericordia se renueva para mí cada amanecer. Amén.',
      petalNote: 'Gracia nueva cada mañana'
    },
    {
      id: 'g6', mood: 'gratitud', ref: 'Salmo 136:1',
      text: 'Alabad a Jehová, porque él es bueno, porque para siempre es su misericordia.',
      application: 'Su bondad no cambia con las circunstancias; permanece firme para siempre.',
      prayer: 'Te alabo, Señor, porque eres bueno y tu amor nunca me falla. Amén.',
      petalNote: 'Su amor es eterno'
    },
    {
      id: 'g7', mood: 'gratitud', ref: 'Salmo 16:11',
      text: 'Me mostrarás la senda de la vida; en tu presencia hay plenitud de gozo; delicias a tu diestra para siempre.',
      application: 'Tu alegría genuina inspira a tu familia y a todos los que cruzan tu camino.',
      prayer: 'Gracias, Dios, por el gozo pleno que encuentro al caminar contigo. Amén.',
      petalNote: 'Plenitud de gozo'
    },
    {
      id: 'g8', mood: 'gratitud', ref: 'Colosenses 3:15',
      text: 'Y la paz de Dios gobierne en vuestros corazones, a la que asimismo fuisteis llamados en un solo cuerpo; y sed agradecidos.',
      application: 'Donde gobierna la gratitud, siempre florecen buenas conversaciones y paz.',
      prayer: 'Señor, que la gratitud sea el perfume de mis palabras hoy. Amén.',
      petalNote: 'Paz y gratitud'
    },
    {
      id: 'g9', mood: 'gratitud', ref: 'Salmo 100:4',
      text: 'Entrad por sus puertas con acción de gracias, por sus atrios con alabanza; alabadle, bendecid su nombre.',
      application: 'Inicia tu jornada con una canción que te eleve el espíritu y verás cómo cambia el día.',
      prayer: 'Señor, entro a este día cantando con gratitud por todo lo que haces. Amén.',
      petalNote: 'Alabanza con alegría'
    },
    {
      id: 'g10', mood: 'gratitud', ref: 'Salmo 126:3',
      text: 'Grandes cosas ha hecho Jehová con nosotros; estaremos alegres.',
      application: 'Mira atrás con orgullo y ternura: Dios te ha sostenido hasta aquí y seguirá haciéndolo.',
      prayer: 'Padre, gracias por las grandes cosas que has hecho y harás en mi vida. Amén.',
      petalNote: 'Grandes cosas hizo Dios'
    },

    // --- DIRECCION (10) ---
    {
      id: 'd1', mood: 'direccion', ref: 'Proverbios 3:5-6',
      text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.',
      application: 'Cuando tengas dudas entre dos caminos, entrega ambos a Dios y camina en paz.',
      prayer: 'Señor, endereza mis caminos y dame paz en cada decisión que tomo. Amén.',
      petalNote: 'Él endereza tus veredas'
    },
    {
      id: 'd2', mood: 'direccion', ref: 'Salmo 119:105',
      text: 'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.',
      application: 'Dios no siempre ilumina diez kilómetros por delante, pero siempre ilumina tu próximo paso.',
      prayer: 'Padre, ilumina hoy el siguiente paso que debo dar con tu Palabra. Amén.',
      petalNote: 'Luz para tu paso'
    },
    {
      id: 'd3', mood: 'direccion', ref: 'Santiago 1:5',
      text: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.',
      application: 'Pedir sabiduría en oración es la mejor estrategia inteligente que existe.',
      prayer: 'Señor, dame tu sabiduría divina para elegir con claridad y acierto. Amén.',
      petalNote: 'Sabiduría abundante'
    },
    {
      id: 'd4', mood: 'direccion', ref: 'Salmo 32:8',
      text: 'Te haré entender, y te enseñaré el camino en que debes andar; sobre ti fijaré mis ojos.',
      application: 'Dios no te guía de lejos: camina a tu lado mirándote con amor y dirección.',
      prayer: 'Dios fiel, enséñame el camino correcto y afina mi discernimiento. Amén.',
      petalNote: 'Sus ojos están sobre ti'
    },
    {
      id: 'd5', mood: 'direccion', ref: 'Isaías 30:21',
      text: 'Entonces tus oídos oirán a tus espaldas palabra que diga: Este es el camino, andad por él; y no echéis a la mano derecha, ni tampoco torzáis a la mano izquierda.',
      application: 'Cuando bajas el ruido por unos instantes, la voz de Su paz se vuelve inconfundible.',
      prayer: 'Espíritu Santo, háblame al corazón y muéstrame por dónde caminar. Amén.',
      petalNote: 'Este es el camino'
    },
    {
      id: 'd6', mood: 'direccion', ref: 'Salmo 37:23',
      text: 'Por Jehová son ordenados los pasos del hombre, y él aprueba su camino.',
      application: 'Ningún desvío inesperado puede arruinar el plan que Dios ya trazó para ti.',
      prayer: 'Señor, ordena mis horarios, mis encuentros y mis oportunidades hoy. Amén.',
      petalNote: 'Pasos ordenados'
    },
    {
      id: 'd7', mood: 'direccion', ref: 'Proverbios 19:21',
      text: 'Muchos pensamientos hay en el corazón del hombre; mas el consejo de Jehová permanecerá.',
      application: 'Soñar y planificar es hermoso; alinear esos sueños con la paz de Dios los hace imparables.',
      prayer: 'Padre, confirma en mi espíritu las ideas que vienen de Ti. Amén.',
      petalNote: 'Su propósito permanece'
    },
    {
      id: 'd8', mood: 'direccion', ref: 'Isaías 48:17',
      text: 'Yo soy Jehová Dios tuyo, que te enseña provechosamente, que te encamina por el camino que debes seguir.',
      application: 'Incluso en los aprendizajes técnicos o digitales, Dios te da mente despejada y buen juicio.',
      prayer: 'Señor, sé mi maestro en cada reto nuevo que decido aprender. Amén.',
      petalNote: 'Él te enseña bien'
    },
    {
      id: 'd9', mood: 'direccion', ref: 'Salmo 25:4',
      text: 'Muéstrame, oh Jehová, tus caminos; enséñame tus sendas.',
      application: 'Una oración de cinco segundos antes de una llamada o decisión cambia todo el resultado.',
      prayer: 'Muéstrame tus caminos, Señor, y dame humildad para seguirlos. Amén.',
      petalNote: 'Guíame en tus sendas'
    },
    {
      id: 'd10', mood: 'direccion', ref: 'Romanos 8:28',
      text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.',
      application: 'Hasta las lecciones difíciles se convierten en escalones de crecimiento para quien ama a Dios.',
      prayer: 'Gracias, Señor, porque incluso lo inesperado obra siempre para mi bien. Amén.',
      petalNote: 'Todo obra para bien'
    },

    // --- ENERGIA 100% (10) ---
    {
      id: 'f1', mood: 'energia', ref: 'Filipenses 4:13',
      text: 'Todo lo puedo en Cristo que me fortalece.',
      application: 'Hoy no hay montaña demasiado alta cuando tu motor interior es la fe.',
      prayer: 'Señor, gracias por ser mi fuerza inagotable en todo lo que enfrento hoy. Amén.',
      petalNote: 'Todo lo puedo en Él'
    },
    {
      id: 'f2', mood: 'energia', ref: 'Nehemías 8:10',
      text: '…no os entristezcáis, porque el gozo de Jehová es vuestra fuerza.',
      application: 'Tu sonrisa y tu actitud positiva son literalmente tu combustible espiritual.',
      prayer: 'Padre, que el gozo de tu Espíritu renueve cada célula y pensamiento mío hoy. Amén.',
      petalNote: 'El gozo es tu fuerza'
    },
    {
      id: 'f3', mood: 'energia', ref: '2 Timoteo 1:7',
      text: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.',
      application: 'Camina hoy con la frente en alto: estás equipada con poder, ternura y disciplina.',
      prayer: 'Gracias, Señor, por darme un espíritu valiente, amoroso y enfocado. Amén.',
      petalNote: 'Poder, amor y firmeza'
    },
    {
      id: 'f4', mood: 'energia', ref: 'Salmo 18:32',
      text: 'Dios es el que me ciñe de poder, y quien hace perfecto mi camino.',
      application: 'Tu vitalidad no es casualidad: es un don precioso que se multiplica cuando lo compartes.',
      prayer: 'Dios mío, lléname de vigor, claridad y gracia en cada tarea de hoy. Amén.',
      petalNote: 'Ceñida de poder'
    },
    {
      id: 'f5', mood: 'energia', ref: 'Proverbios 31:25',
      text: 'Fuerza y honor son su vestidura; y se ríe de lo por venir.',
      application: 'Enfrenta el mañana con ilusión y confianza: lo mejor todavía está por llegar.',
      prayer: 'Señor, vísteme de fortaleza, dignidad y alegría ante todo lo que viene. Amén.',
      petalNote: 'Fuerza, honor y sonrisa'
    },
    {
      id: 'f6', mood: 'energia', ref: 'Salmo 28:7',
      text: 'Jehová es mi fortaleza y mi escudo; en él confió mi corazón, y fui ayudado, por lo que se gozó mi corazón.',
      application: 'Cuando el corazón confía, la energía fluye y hasta el trabajo pesado se disfruta.',
      prayer: 'Señor, eres mi fortaleza y mi escudo; hoy celebro tu respaldo. Amén.',
      petalNote: 'Mi fortaleza y escudo'
    },
    {
      id: 'f7', mood: 'energia', ref: 'Efesios 3:20',
      text: 'Y a Aquel que es poderoso para hacer todas las cosas mucho más abundantemente de lo que pedimos o entendemos, según el poder que actúa en nosotros…',
      application: 'Atrévete a imaginar en grande: Dios siempre supera nuestras mejores expectativas.',
      prayer: 'Padre, ensancha mi fe para creer por cosas más grandes de las que imagino. Amén.',
      petalNote: 'Mucho más allá de lo soñado'
    },
    {
      id: 'f8', mood: 'energia', ref: 'Salmo 118:14',
      text: 'Mi fortaleza y mi cántico es JAH, y él me ha sido por salvación.',
      application: 'Pon música que te llene el alma y haz que tu día suene a victoria.',
      prayer: 'Señor, que hoy mi vida sea un canto vivo de energía, fe y gratitud. Amén.',
      petalNote: 'Mi fuerza y mi canto'
    },
    {
      id: 'f9', mood: 'energia', ref: 'Mateo 5:16',
      text: 'Así alumbre vuestra luz delante de los hombres, para que vean vuestras buenas obras, y glorifiquen a vuestro Padre que está en los cielos.',
      application: 'Tu energía contagiosa deja huella en cada cliente, vecino y familiar que te encuentra.',
      prayer: 'Señor, haz que mi luz hoy anime y bendiga a alguien que lo necesite. Amén.',
      petalNote: 'Alumbra con tu luz'
    },
    {
      id: 'f10', mood: 'energia', ref: 'Romanos 8:37',
      text: 'Antes, en todas estas cosas somos más que vencedores por medio de aquel que nos amó.',
      application: 'No caminas para ver si ganas: caminas sabiendo que Su amor ya te dio la victoria.',
      prayer: 'Gracias, Jesús, por hacerme más que vencedora hoy y cada día. Amén.',
      petalNote: 'Más que vencedora'
    }
  ];

  /* 30 Chispas Emprendedoras + IA practicas, positivas y concretas */
  const SPARKS = [
    { id: 's1', tag: 'IA + Creatividad', title: 'Colección de canciones personalizadas', tip: 'Ofrece paquetes de 1 canción hecha con IA + tarjeta digital con mensaje para cumpleaños, bodas o aniversarios. Tus canciones ya gustan mucho en la familia.' },
    { id: 's2', tag: 'Fe + Digital', title: 'Tarjetas devocionales diarias para WhatsApp', tip: 'Usa las tarjetas PNG de este santuario o combina versículos con diseños minimalistas para crear un canal o pack semanal de bendiciones.' },
    { id: 's3', tag: 'Productividad', title: 'Notas de voz mientras manejas', tip: 'Cada vez que se te ocurra una idea en ruta, usa el micrófono de la Libreta Privada cuando estés estacionada. Las mejores ideas nacen en movimiento.' },
    { id: 's4', tag: 'Emprendimiento', title: 'Micro-encuestas de 3 preguntas', tip: 'Antes de invertir dinero en un producto, arma una encuesta corta con IA y envíala a 15 conocidos para descubrir qué pagarían primero.' },
    { id: 's5', tag: 'IA + Ventas', title: 'Descripciones irresistibles en 1 minuto', tip: 'Pídele a la IA tres versiones de tu mensaje de venta: una emocional, una corta para estado de WhatsApp y una con urgencia suave.' },
    { id: 's6', tag: 'Logística', title: 'Tu experiencia real vale oro', tip: 'Conoces de cerca cómo funcionan las entregas, el empaque y la atención al cliente: usa ese criterio para asesorar pequeños negocios locales.' },
    { id: 's7', tag: 'Regalos Digitales', title: 'Álbumes e invitaciones interactivas', tip: 'Así como ya has creado formularios y páginas, ofrece invitaciones digitales para quinceañeros, baby showers y cenas familiares.' },
    { id: 's8', tag: 'Mentalidad', title: 'Regla del 1% diario', tip: '15 minutos diarios dedicados a aprender una herramienta nueva de IA equivalen a más de 90 horas de ventaja al año.' },
    { id: 's9', tag: 'Servicio', title: 'El detalle que nadie olvida', tip: 'Una nota escrita a mano o un audio agradeciendo una compra convierte a un comprador único en un cliente que te recomienda.' },
    { id: 's10', tag: 'IA + Contenido', title: 'Calendario semanal sin estrés', tip: 'Cada domingo pídele a la IA 7 ideas cortas de frases, consejos o versículos para publicar en tus estados de WhatsApp durante la semana.' },
    { id: 's11', tag: 'Finanzas', title: 'Valida antes de comprar stock', tip: 'Publica una foto prototipo o preventa primero; cuando tengas 3 pedidos confirmados, recién invierte. Riesgo casi cero.' },
    { id: 's12', tag: 'Comunidad', title: 'Círculo de mujeres emprendedoras', tip: 'Crea un pequeño grupo de 5 amigas activas donde compartan una meta semanal y un versículo de ánimo.' },
    { id: 's13', tag: 'IA + Estudio', title: 'Resumen bíblico en lenguaje claro', tip: 'Usa el botón "Profundizar con IA" en la pestaña Palabra para estudiar el contexto histórico de cualquier versículo en 2 minutos.' },
    { id: 's14', tag: 'Marca Personal', title: 'Tu sello: calidez + energía', tip: 'La gente no solo compra un producto: confía en tu actitud positiva y en tu dedicación. Muestra tu proceso real.' },
    { id: 's15', tag: 'Automatización', title: 'Respuestas rápidas de WhatsApp Business', tip: 'Guarda 5 respuestas listas (saludo, catálogo, precios, pago y gracias) para atender clientes en segundos aunque estés ocupada.' },
    { id: 's16', tag: 'Diseño', title: 'Menos es más en tus artes', tip: 'Un fondo oscuro limpio, dos colores como máximo y letra grande legible desde el celular venden más que diez adornos juntos.' },
    { id: 's17', tag: 'IA + Audio', title: 'Audiocuentos y mensajes para niños', tip: 'Graba o diseña cuentos cortos cristianos con valores y música suave para padres ocupados. Excelente nicho digital.' },
    { id: 's18', tag: 'Hábitos', title: 'Energía antes que agenda', tip: 'Agua, respiración profunda de 60 segundos y una oración al iniciar valen más que tres cafés apurados.' },
    { id: 's19', tag: 'Productos', title: 'Paquetes por temporada', tip: 'Reorganiza lo que ya vendes en combos de Día de la Madre, Navidad, San Valentín o Gracias. Mismo esfuerzo, mayor valor.' },
    { id: 's20', tag: 'IA + Clientes', title: 'Checklist de entrega perfecta', tip: 'Pídele a la IA una lista de verificación de 5 pasos para preparar pedidos sin errores y ganar reseñas de 5 estrellas.' },
    { id: 's21', tag: 'Aprendizaje', title: 'Aprende enseñando', tip: 'Cada truco de IA que descubras, explícaselo en un audio de 1 minuto a un familiar. Al explicarlo lo dominas el doble.' },
    { id: 's22', tag: 'Crecimiento', title: 'Un cliente feliz trae tres', tip: 'Al cerrar una venta, pregunta con naturalidad: "¿A quién más crees que le haría feliz un detalle así?"' },
    { id: 's23', tag: 'Enfoque', title: 'Una meta principal por mes', tip: 'Es mejor terminar 1 mini-proyecto al 100% en 30 días que abrir 5 al 20%. Tu constancia hace la magia.' },
    { id: 's24', tag: 'IA + Regalos', title: 'Guía personalizada de regalos', tip: 'Crea un formulario breve que ayude a elegir el regalo perfecto según edad, gustos y presupuesto — puedes cobrar por el servicio completo.' },
    { id: 's25', tag: 'Gratitud + Negocio', title: 'Propósito sobre prisa', tip: 'Recuerda para qué emprendes: libertad, servicio, creatividad y ayudar a otros. El propósito sostiene los días retadores.' },
    { id: 's26', tag: 'Tiempo', title: 'Bloque sagrado de 25 minutos', tip: 'Cuando llegues a casa, prueba 25 minutos sin distracciones solo para tu proyecto; descansarás sabiendo que avanzaste.' },
    { id: 's27', tag: 'Diferenciación', title: 'Cuenta tu historia', tip: 'Una mujer activa, de fe y apasionada por aprender tecnología tiene una historia muy inspiradora. ¡Compártela sin pena!' },
    { id: 's28', tag: 'IA + Organización', title: 'Presupuesto simple en 3 columnas', tip: 'Pídele a la IA una plantilla sencilla: Ingreso, Gasto y Diezmo/Ahorro. Claridad total trae paz mental.' },
    { id: 's29', tag: 'Innovación', title: 'Códigos QR en tarjetas físicas', tip: 'Cualquier tarjeta, etiqueta o postre puede llevar un QR hacia un video, canción o mensaje especial. ¡Un toque sorpresa inolvidable!' },
    { id: 's30', tag: 'Fe y Visión', title: 'Pide ideas mientras oras', tip: 'Al empezar cada semana, pregúntale a Dios: "¿Qué problema real puedo aliviar hoy con mis talentos?" Ahí suelen nacer los mejores negocios.' }
  ];

  /* Oraculo Geometrico: 12 x 12 x 12 = 1,728 combinaciones utiles */
  const ORACLE = {
    talents: [
      'Canciones y dedicatorias personalizadas',
      'Tarjetas e invitaciones interactivas',
      'Empaques y detalles sorpresa',
      'Mensajes de fe y devocionales cortos',
      'Asesoría práctica de organización y rutas',
      'Guías digitales paso a paso',
      'Cuentos con valores para niños',
      'Packs de frases para estados de WhatsApp',
      'Micro-talleres de herramientas IA fáciles',
      'Catálogos digitales elegantes',
      'Recordatorios y calendarios imprimibles',
      'Regalos de gratitud para empresas locales'
    ],
    audiences: [
      'familias que celebran fechas especiales',
      'mujeres emprendedoras ocupadas',
      'personas que trabajan en la calle o conduciendo',
      'grupos de iglesia y círculos de oración',
      'pequeños negocios locales',
      'madres y abuelas creativas',
      'parejas que celebran aniversarios',
      'personas que empiezan a aprender IA',
      'clientes que buscan detalles económicos y memorables',
      'maestros y coordinadores escolares',
      'equipos de trabajo que necesitan ánimo',
      'amigos en el extranjero que extrañan a su familia'
    ],
    aiLevers: [
      'creado con música y letras asistidas por IA',
      'acompañado de una página web con código QR',
      'automatizado con respuestas rápidas de WhatsApp Business',
      'entregado en paquete mensual por suscripción accesible',
      'diseñado con plantillas reutilizables en 10 minutos',
      'potenciado con voz en audio + tarjeta visual HD',
      'validado primero con una mini-encuesta de 3 preguntas',
      'presentado como combo especial de temporada',
      'enriquecido con una mini-guía de oración o gratitud',
      'impulsado por un reto positivo de 7 días',
      'personalizado con el nombre y significado de quien lo recibe',
      'optimizado para compartirse con 1 clic en estados'
    ]
  };

  function getDayOfYear(date) {
    const d = date ? new Date(date) : new Date();
    const start = new Date(d.getFullYear(), 0, 0);
    const diff = d - start;
    return Math.floor(diff / 86400000);
  }

  function getDailyIndex(length, date) {
    if (!length || length <= 0) return 0;
    const d = date ? new Date(date) : new Date();
    const seed = d.getFullYear() * 1000 + getDayOfYear(d);
    return Math.abs(seed) % length;
  }

  function getTodayKey(date) {
    const d = date ? new Date(date) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getGreeting(date) {
    const h = (date ? new Date(date) : new Date()).getHours();
    if (h >= 5 && h < 12) return 'Buenos días, Tía Lupy';
    if (h >= 12 && h < 19) return 'Buenas tardes, Tía Lupy';
    return 'Buenas noches, campeona';
  }

  function getMoodById(id) {
    return MOODS.find((m) => m.id === id) || MOODS[0];
  }

  function getFractalById(id) {
    return FRACTALS.find((f) => f.id === id) || FRACTALS[0];
  }

  window.LupyData = {
    LETTER,
    NEPHEW_HUGS,
    FRACTALS,
    MOODS,
    SOUNDSCAPES,
    VERSES,
    SPARKS,
    ORACLE,
    getDayOfYear,
    getDailyIndex,
    getTodayKey,
    getGreeting,
    getMoodById,
    getFractalById
  };
})(window);
