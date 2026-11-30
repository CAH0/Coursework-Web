'use strict';

const db = require('../db');

// ---------------------------------------------------------------------------
// Данные для seed. Скрипт идемпотентен: если part_offers уже заполнены,
// он ничего не делает. Всё остальное вставляется одной транзакцией.
// ---------------------------------------------------------------------------

const BRANDS = [
  'Lada',
  'Toyota',
  'Volkswagen',
  'BMW',
  'Mercedes-Benz',
  'Kia',
  'Hyundai',
  'Ford',
  'Renault',
  'Nissan',
  'Skoda',
  'Mazda'
];

const MODELS = {
  Lada: [
    ['Granta', 2011, 2024],
    ['Vesta', 2015, 2024],
    ['Niva', 1977, 2024]
  ],
  Toyota: [
    ['Corolla', 2000, 2024],
    ['Camry', 2002, 2024],
    ['RAV4', 2006, 2024]
  ],
  Volkswagen: [
    ['Polo', 2010, 2024],
    ['Golf', 2004, 2024],
    ['Tiguan', 2008, 2024]
  ],
  BMW: [
    ['3 Series', 2005, 2024],
    ['5 Series', 2004, 2024],
    ['X5', 2007, 2024]
  ],
  'Mercedes-Benz': [
    ['C-Class', 2007, 2024],
    ['E-Class', 2005, 2024],
    ['GLC', 2015, 2024]
  ],
  Kia: [
    ['Rio', 2011, 2024],
    ['Sportage', 2010, 2024],
    ['Ceed', 2007, 2024]
  ],
  Hyundai: [
    ['Solaris', 2011, 2024],
    ['Creta', 2016, 2024],
    ['Tucson', 2010, 2024]
  ],
  Ford: [
    ['Focus', 2005, 2024],
    ['Mondeo', 2007, 2024],
    ['Kuga', 2008, 2024]
  ],
  Renault: [
    ['Logan', 2004, 2024],
    ['Duster', 2010, 2024],
    ['Sandero', 2009, 2024]
  ],
  Nissan: [
    ['Almera', 2012, 2018],
    ['Qashqai', 2007, 2024],
    ['X-Trail', 2007, 2024]
  ],
  Skoda: [
    ['Octavia', 2004, 2024],
    ['Rapid', 2012, 2024],
    ['Kodiaq', 2017, 2024]
  ],
  Mazda: [
    ['3', 2004, 2024],
    ['6', 2008, 2024],
    ['CX-5', 2012, 2024]
  ]
};

const CATEGORIES = [
  'Двигатель',
  'Тормозная система',
  'Подвеска',
  'Фильтры',
  'Электрика',
  'Кузов',
  'Трансмиссия',
  'Масла и жидкости',
  'Охлаждение',
  'Рулевое управление'
];

const PROVIDERS = [
  {
    name: 'ООО "АвтоПоставка"',
    address: 'г. Нижний Новгород, ул. Автомобильная, д. 12',
    phone: '+7 (831) 567-89-01'
  },
  {
    name: 'ИП Смирнов В.П.',
    address: 'г. Самара, ул. Гаражная, д. 7',
    phone: '+7 (846) 678-90-12'
  },
  {
    name: 'ООО "ГаражСнаб"',
    address: 'г. Новосибирск, ул. Станционная, д. 31',
    phone: '+7 (383) 789-01-23'
  },
  {
    name: 'АО "МоторДеталь"',
    address: 'г. Челябинск, пр. Ленина, д. 88',
    phone: '+7 (351) 890-12-34'
  },
  {
    name: 'ООО "СеверЗапчасть"',
    address: 'г. Санкт-Петербург, ул. Индустриальная, д. 5',
    phone: '+7 (812) 901-23-45'
  },
  {
    name: 'ИП Кузнецов Д.А.',
    address: 'г. Ростов-на-Дону, ул. Механическая, д. 19',
    phone: '+7 (863) 012-34-56'
  }
];

// [название, артикул, базовая цена Economy]
const ITEM_CATALOG = [
  [
    'Двигатель',
    [
      ['Ремень ГРМ GATES 5PK1075', 'RG-5PK1075', 1200],
      ['Свеча зажигания NGK BKR6E', 'SV-BKR6E', 300],
      ['Прокладка ГБЦ Elring', 'DV-PROKL-01', 850],
      ['Поршневые кольца Mahle', 'DV-KOLCA-02', 1600],
      ['Масляный насос Krauf', 'DV-OILP-03', 2100],
      ['Катушка зажигания Bosch', 'DV-COIL-04', 1450],
      ['Ремень генератора Gates', 'DV-BELT-05', 420],
      ['Натяжитель цепи INA', 'DV-TENS-06', 2350],
      ['Сальник коленвала Corteco', 'DV-SEAL-07', 310],
      ['Термостат Wahler', 'DV-THERM-08', 540]
    ]
  ],
  [
    'Тормозная система',
    [
      ['Тормозные колодки передние Brembo P68035', 'TP-P68035', 2150],
      ['Колодки задние TRW', 'BR-PAD-02', 1350],
      ['Диск тормозной передний ATE', 'BR-DISC-03', 2450],
      ['Барабан тормозной задний', 'BR-DRUM-04', 1980],
      ['Суппорт передний правый', 'BR-CAL-05', 3800],
      ['Шланг тормозной армированный', 'BR-HOSE-06', 370],
      ['Датчик ABS передний', 'BR-ABS-07', 1250],
      ['Ремкомплект суппорта', 'BR-REPAIR-08', 560],
      ['Цилиндр тормозной задний', 'BR-CYL-09', 890],
      ['Трос ручного тормоза', 'BR-CABLE-10', 640]
    ]
  ],
  [
    'Подвеска',
    [
      ['Амортизатор передний KYB', 'SU-SHOCK-01', 3200],
      ['Амортизатор задний KYB', 'SU-SHOCK-02', 2900],
      ['Пружина передняя', 'SU-SPRING-03', 1900],
      ['Шаровая опора Lemforder', 'SU-BALL-04', 780],
      ['Сайлентблок рычага', 'SU-SIL-05', 260],
      ['Рычаг передний нижний', 'SU-ARM-06', 1850],
      ['Стойка стабилизатора', 'SU-LINK-07', 340],
      ['Ступица передняя', 'SU-HUB-08', 2600],
      ['Подшипник ступицы', 'SU-BEAR-09', 720],
      ['Опорный подшипник', 'SU-TOPB-10', 480]
    ]
  ],
  [
    'Фильтры',
    [
      ['Фильтр масляный MANN W914/2', 'FM-W914/2', 320],
      ['Фильтр воздушный MANN', 'FL-AIR-02', 450],
      ['Фильтр салонный угольный', 'FL-CAB-03', 380],
      ['Фильтр топливный', 'FL-FUEL-04', 520],
      ['Фильтр ГУР', 'FL-PS-05', 290],
      ['Фильтр АКПП', 'FL-ATF-06', 610],
      ['Фильтр вакуумный', 'FL-VAC-07', 230],
      ['Прокладка фильтра', 'FL-GASK-08', 90],
      ['Сетка бензонасоса', 'FL-MESH-09', 310],
      ['Фильтр осушителя', 'FL-DR-10', 740]
    ]
  ],
  [
    'Электрика',
    [
      ['Аккумулятор 60Ah', 'EL-BAT-01', 3900],
      ['Генератор 115A', 'EL-ALT-02', 4200],
      ['Стартер', 'EL-STR-03', 3100],
      ['Свеча накаливания', 'EL-GLOW-04', 460],
      ['Лампа H4', 'EL-LAMP-05', 310],
      ['Датчик кислорода', 'EL-O2-06', 1850],
      ['Датчик температуры', 'EL-TEMP-07', 560],
      ['Реле 12V', 'EL-RELAY-08', 190],
      ['Предохранитель', 'EL-FUSE-09', 40],
      ['Провод высоковольтный', 'EL-WIRE-10', 380]
    ]
  ],
  [
    'Кузов',
    [
      ['Бампер передний', 'KU-BUMP-01', 3800],
      ['Бампер задний', 'KU-BUMP-02', 3500],
      ['Крыло переднее', 'KU-FEND-03', 2400],
      ['Капот', 'KU-HOOD-04', 3900],
      ['Дверь передняя', 'KU-DOOR-05', 3700],
      ['Зеркало боковое', 'KU-MIRR-06', 1400],
      ['Решётка радиатора', 'KU-GRILL-07', 850],
      ['Подкрылок', 'KU-ARCH-08', 420]
    ]
  ],
  [
    'Трансмиссия',
    [
      ['Комплект сцепления Sachs', 'TR-CLUTCH-01', 3700],
      ['Диск сцепления', 'TR-DISC-02', 1900],
      ['Трос сцепления', 'TR-CABLE-03', 380],
      ['ШРУС наружный', 'TR-CV-04', 1250],
      ['Пыльник ШРУСа', 'TR-BOOT-05', 260],
      ['Прокладка поддона АКПП', 'TR-PAN-06', 480],
      ['Сальник полуоси', 'TR-SEAL-07', 290],
      ['Подшипник первичного вала', 'TR-BEAR-08', 740]
    ]
  ],
  [
    'Масла и жидкости',
    [
      ['Моторное масло 5W-30 4л', 'OL-5W30-01', 2200],
      ['Моторное масло 5W-40 4л', 'OL-5W40-02', 2100],
      ['Антифриз 5л', 'OL-COOL-03', 750],
      ['Тормозная жидкость DOT-4 1л', 'OL-DOT4-04', 320],
      ['Жидкость ГУР 1л', 'OL-PS-05', 480],
      ['Масло АКПП 1л', 'OL-ATF-06', 620],
      ['Промывка двигателя 0.5л', 'OL-FLUSH-07', 310],
      ['Смазка литиевая 1кг', 'OL-GREASE-08', 420]
    ]
  ],
  [
    'Охлаждение',
    [
      ['Радиатор охлаждения', 'CO-RAD-01', 3400],
      ['Патрубок радиатора', 'CO-HOSE-02', 390],
      ['Водяной насос', 'CO-PUMP-03', 1450],
      ['Расширительный бачок', 'CO-TANK-04', 520],
      ['Вентилятор охлаждения', 'CO-FAN-05', 1600],
      ['Корпус термостата', 'CO-THERM-06', 680]
    ]
  ],
  [
    'Рулевое управление',
    [
      ['Рейка рулевая', 'RU-RACK-01', 3900],
      ['Тяга рулевая', 'RU-TIE-02', 520],
      ['Наконечник рулевой', 'RU-END-03', 380],
      ['Насос ГУР', 'RU-PUMP-04', 3100],
      ['Колонка рулевая', 'RU-COL-05', 1900],
      ['Пыльник рейки', 'RU-BOOT-06', 300]
    ]
  ]
];

const GRADES = ['OEM', 'Original', 'Premium', 'Analog', 'Economy'];
const GRADE_FACTOR = {
  OEM: 3.6,
  Original: 2.8,
  Premium: 2.2,
  Analog: 1.5,
  Economy: 1
};
const GRADE_SCORE = {
  OEM: 5,
  Original: 4,
  Premium: 3,
  Analog: 2,
  Economy: 1
};

function mulberry32(seed) {
  let state = seed;

  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20260201);

function shuffle(list) {
  const copy = list.slice();

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  return copy;
}

function randomInt(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

const findBrand = db.prepare('SELECT brand_id FROM car_brands WHERE name = ?');
const insertBrand = db.prepare('INSERT INTO car_brands (name) VALUES (?)');
const findCategory = db.prepare('SELECT category_id FROM categories WHERE name = ?');
const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
const findModel = db.prepare('SELECT model_id FROM car_models WHERE brand_id = ? AND name = ?');
const insertModel = db.prepare(
  'INSERT INTO car_models (brand_id, name, year_from, year_to) VALUES (?, ?, ?, ?)'
);
const findProvider = db.prepare('SELECT p_user_ID FROM provider WHERE p_name = ?');
const insertProvider = db.prepare(
  'INSERT INTO provider (p_name, p_address, p_phone) VALUES (?, ?, ?)'
);
const findItem = db.prepare('SELECT i_item_ID FROM items WHERE i_number = ?');
const insertItem = db.prepare(
  'INSERT INTO items (i_name, i_number, category_id) VALUES (?, ?, ?)'
);
const updateItemCategory = db.prepare('UPDATE items SET category_id = ? WHERE i_item_ID = ?');
const insertCompatibility = db.prepare(
  'INSERT OR IGNORE INTO item_compatibility (item_id, model_id) VALUES (?, ?)'
);
const insertOffer = db.prepare(`
  INSERT INTO part_offers
    (item_id, provider_id, price, quality_grade, quality_score, stock, delivery_days)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

function ensureBrand(name) {
  const row = findBrand.get(name);

  if (row) {
    return row.brand_id;
  }

  return insertBrand.run(name).lastInsertRowid;
}

function ensureCategory(name) {
  const row = findCategory.get(name);

  if (row) {
    return row.category_id;
  }

  return insertCategory.run(name).lastInsertRowid;
}

function ensureModel(brandId, name, yearFrom, yearTo) {
  const row = findModel.get(brandId, name);

  if (row) {
    return row.model_id;
  }

  return insertModel.run(brandId, name, yearFrom, yearTo).lastInsertRowid;
}

function ensureProvider(provider) {
  const row = findProvider.get(provider.name);

  if (row) {
    return row.p_user_ID;
  }

  return insertProvider.run(provider.name, provider.address, provider.phone).lastInsertRowid;
}

function ensureItem(name, number, categoryId) {
  const row = findItem.get(number);

  if (row) {
    updateItemCategory.run(categoryId, row.i_item_ID);
    return row.i_item_ID;
  }

  return insertItem.run(name, number, categoryId).lastInsertRowid;
}

const existingOffers = db
  .prepare('SELECT COUNT(*) AS count FROM part_offers')
  .get().count;

if (existingOffers > 0) {
  console.log('seed already applied');
  db.close();
  process.exit(0);
}

const seed = db.transaction(() => {
  const brandIds = {};
  BRANDS.forEach((name) => {
    brandIds[name] = ensureBrand(name);
  });

  const modelIds = [];
  Object.keys(MODELS).forEach((brandName) => {
    MODELS[brandName].forEach((model) => {
      modelIds.push(ensureModel(brandIds[brandName], model[0], model[1], model[2]));
    });
  });

  const categoryIds = {};
  CATEGORIES.forEach((name) => {
    categoryIds[name] = ensureCategory(name);
  });

  PROVIDERS.forEach((provider) => {
    ensureProvider(provider);
  });

  const providerIds = db
    .prepare('SELECT p_user_ID FROM provider ORDER BY p_user_ID ASC')
    .all()
    .map((row) => row.p_user_ID);

  const items = [];
  ITEM_CATALOG.forEach(([categoryName, entries]) => {
    entries.forEach(([name, number, basePrice]) => {
      const id = ensureItem(name, number, categoryIds[categoryName]);
      items.push({ id: id, basePrice: basePrice });
    });
  });

  let compatibilityCount = 0;
  items.forEach((item) => {
    const count = randomInt(3, 5);
    const chosenModels = shuffle(modelIds).slice(0, count);
    chosenModels.forEach((modelId) => {
      insertCompatibility.run(item.id, modelId);
      compatibilityCount += 1;
    });
  });

  let offersCount = 0;
  items.forEach((item) => {
    const count = randomInt(3, 5);
    const providers = shuffle(providerIds).slice(0, count);
    const extraGrades = shuffle(GRADES.filter((grade) => grade !== 'OEM' && grade !== 'Economy'));
    const grades = shuffle(['OEM', 'Economy'].concat(extraGrades.slice(0, count - 2)));

    providers.forEach((providerId, index) => {
      const grade = grades[index];
      const jitter = 0.9 + random() * 0.2;
      let price = Math.round(item.basePrice * GRADE_FACTOR[grade] * jitter * 100) / 100;

      if (price < 300) {
        price = 300;
      }
      if (price > 15000) {
        price = 15000;
      }

      insertOffer.run(
        item.id,
        providerId,
        price,
        grade,
        GRADE_SCORE[grade],
        randomInt(0, 60),
        randomInt(1, 7)
      );
      offersCount += 1;
    });
  });

  return {
    brands: BRANDS.length,
    models: modelIds.length,
    categories: CATEGORIES.length,
    items: items.length,
    compatibility: compatibilityCount,
    offers: offersCount
  };
});

try {
  const result = seed();
  console.log('seed applied');
  console.log(`brands: ${result.brands}`);
  console.log(`models: ${result.models}`);
  console.log(`categories: ${result.categories}`);
  console.log(`items: ${result.items}`);
  console.log(`compatibility: ${result.compatibility}`);
  console.log(`offers: ${result.offers}`);
} catch (error) {
  console.error('seed failed:', error);
  process.exitCode = 1;
} finally {
  db.close();
}
