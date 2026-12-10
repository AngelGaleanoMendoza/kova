// Catálogo de Kova Perfumería.
// Para agregar un perfume: copia un bloque, cambia los datos y pon la foto en assets/products/.
// para: "el" | "ella"   ·   familia: una de las claves de FAMILIAS   ·   agotado: true/false

window.KOVA_CONFIG = {
  // Número de WhatsApp del negocio, con código de país y sin espacios ni "+".
  whatsapp: "50584042102",
  moneda: "USD",
  // Tipo de cambio para mostrar precios en córdobas (C$). Los precios se escriben en dólares.
  tasaCordoba: 37,
  // Desde cuántas unidades aplica precio especial de mayorista (se cotiza por WhatsApp).
  mayoristaDesde: 3,
  // Perfumes que aparecen en "Novedades" del inicio (por id, en este orden).
  novedades: ["valentino-born-in-roma", "ariana-grande-cloud", "212-vip-women", "club-de-nuit-intense-man"],
};

window.FAMILIAS = {
  citricos:   { nombre: "Cítricos",   describe: "Limón, bergamota, mandarina",  img: "assets/notes/citricos.jpg" },
  aromaticos: { nombre: "Aromáticos", describe: "Salvia, menta, lavanda",       img: "assets/notes/aromaticos.jpg" },
  dulces:     { nombre: "Dulces",     describe: "Vainilla y notas cálidas",     img: "assets/notes/dulces.jpg" },
  frutales:   { nombre: "Frutales",   describe: "Grosella, frutos rojos, maracuyá", img: "assets/notes/frutales.jpg" },
  florales:   { nombre: "Florales",   describe: "Rosa y flores blancas",        img: "assets/notes/florales.jpg" },
  especiados: { nombre: "Especiados", describe: "Cardamomo y especias",         img: "assets/notes/especiados.jpg" },
};

window.PRODUCTOS = [
  { id: "hawas-kobra", marca: "Rasasi", nombre: "Hawas Kobra", para: "el", familia: "citricos", nota: "Bergamota", precio: 65,
    texto: "Fresco y brillante de salida, con un fondo oscuro que dura. Buen todoterreno para el día." },
  { id: "hawas-elixir", marca: "Rasasi", nombre: "Hawas Elixir", para: "el", familia: "dulces", nota: "Vainilla", precio: 69,
    texto: "La versión cálida de Hawas: vainilla envolvente para la noche y el clima fresco." },
  { id: "hawas-fire", marca: "Rasasi", nombre: "Hawas Fire", para: "el", familia: "aromaticos", nota: "Salvia", precio: 65,
    texto: "Herbal y especiado, con carácter. Para quien quiere algo distinto a lo de siempre." },
  { id: "odyssey-white", marca: "Armaf", nombre: "Odyssey White Edition", para: "el", familia: "aromaticos", nota: "Menta", precio: 45,
    texto: "Limpio y mentolado. De esos perfumes que se sienten como recién bañado." },
  { id: "odyssey-wild-one", marca: "Armaf", nombre: "Odyssey Wild One", para: "el", familia: "citricos", nota: "Limón", precio: 45,
    texto: "Cítrico intenso con un toque dorado. Ideal para el calor." },
  { id: "odyssey-mandarin-sky", marca: "Armaf", nombre: "Odyssey Mandarin Sky", para: "el", familia: "citricos", nota: "Mandarina", precio: 49,
    texto: "Mandarina jugosa y dulce. Llama la atención sin pasarse." },
  { id: "odyssey-mandarin-vintage", marca: "Armaf", nombre: "Odyssey Mandarin Vintage", para: "el", familia: "citricos", nota: "Naranja", precio: 49,
    texto: "Una mandarina más madura y suave, con aire retro." },
  { id: "club-de-nuit-intense-man", marca: "Armaf", nombre: "Club de Nuit Intense Man", para: "el", familia: "frutales", nota: "Grosella negra", precio: 49,
    texto: "Frutal y ahumado. Uno de los más pedidos para salir de noche." },
  { id: "club-de-nuit-woman", marca: "Armaf", nombre: "Club de Nuit Woman", para: "ella", familia: "florales", nota: "Rosa", precio: 45,
    texto: "Rosa elegante y madura. Funciona igual en la oficina que en una cena." },
  { id: "212-vip-women", marca: "Carolina Herrera", nombre: "212 VIP Women", para: "ella", familia: "frutales", nota: "Maracuyá", precio: 95,
    texto: "Fiestero y dulce, con fruta tropical al frente." },
  { id: "212-sexy-women", marca: "Carolina Herrera", nombre: "212 Sexy Women", para: "ella", familia: "frutales", nota: "Frutos rojos", precio: 90, agotado: true,
    texto: "Frutos rojos y un fondo suave y sensual." },
  { id: "212-women", marca: "Carolina Herrera", nombre: "212 Women", para: "ella", familia: "florales", nota: "Flores blancas", precio: 90, agotado: true,
    texto: "Floral limpio y ligero, para todos los días." },
  { id: "ariana-grande-cloud", marca: "Ariana Grande", nombre: "Cloud", para: "ella", familia: "aromaticos", nota: "Lavanda", precio: 95,
    texto: "Lavanda cremosa y dulce, como su nombre: suave y ligera." },
  { id: "acqua-di-parisis", marca: "Reyane Tradition", nombre: "Acqua di Parisis", para: "ella", familia: "citricos", nota: "Bergamota", precio: 35,
    texto: "Cítrico luminoso a muy buen precio. Para usar sin pensarlo." },
  { id: "valentino-born-in-roma", marca: "Valentino", nombre: "Born in Roma Donna", para: "ella", familia: "especiados", nota: "Cardamomo", precio: 165,
    texto: "Especiado y moderno, con una estela que se nota. La pieza de lujo del catálogo." },
];
