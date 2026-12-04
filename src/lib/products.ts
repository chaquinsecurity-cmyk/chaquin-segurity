
export const products = [
  {
    id: "camara-ip",
    price: 180000,
    image: "/productos/camara.png",
    name: {
      es: "Cámara de seguridad IP",
      en: "IP Security Camera",
      pt: "Câmera de segurança IP",
    },
    description: {
      es: "Vigilancia en alta definición para interiores y exteriores.",
      en: "High-definition indoor and outdoor surveillance.",
      pt: "Vigilância em alta definição para interiores e exteriores.",
    },
  },
  {
    id: "videoportero",
    price: 350000,
    image: "/productos/videoportero.png",
    name: {
      es: "Videoportero inteligente",
      en: "Smart Video Doorbell",
      pt: "Videoporteiro inteligente",
    },
    description: {
      es: "Identifica visitantes y controla el acceso a distancia.",
      en: "Identify visitors and control access remotely.",
      pt: "Identifique visitantes e controle o acesso remotamente.",
    },
  },
  {
    id: "alarma",
    price: 250000,
    image: "/productos/alarma.png",
    name: {
      es: "Sistema de alarma",
      en: "Alarm System",
      pt: "Sistema de alarme",
    },
    description: {
      es: "Protección para hogares y establecimientos comerciales.",
      en: "Protection for homes and businesses.",
      pt: "Proteção para residências e estabelecimentos comerciais.",
    },
  },
  {
    id: "sensor",
    price: 85000,
    image: "/productos/sensor.png",
    name: {
      es: "Sensor de movimiento",
      en: "Motion Sensor",
      pt: "Sensor de movimento",
    },
    description: {
      es: "Detecta movimientos en las zonas protegidas.",
      en: "Detects movement in protected areas.",
      pt: "Detecta movimentos nas áreas protegidas.",
    },
  },
];

export type Product = (typeof products)[number];
