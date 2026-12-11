'use strict';

const { initDb, query, withTransaction, closePool } = require('../db');

const RESET = process.argv.slice(2).indexOf('--reset') !== -1;

// ---------------------------------------------------------------------------
// Справочники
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
  'Mazda',
  'Audi',
  'Honda',
  'Mitsubishi',
  'Peugeot',
  'Citroen',
  'Opel',
  'Chevrolet',
  'Subaru'
];

const MODELS = {
  Lada: [
    ['Granta', 2011, 2024],
    ['Vesta', 2015, 2024],
    ['Niva', 1977, 2024],
    ['Largus', 2012, 2024],
    ['Kalina', 2004, 2018],
    ['Priora', 2007, 2018]
  ],
  Toyota: [
    ['Camry', 2006, 2024],
    ['Corolla', 2000, 2024],
    ['RAV4', 2000, 2024],
    ['Land Cruiser', 2000, 2024],
    ['Highlander', 2007, 2024],
    ['Yaris', 2005, 2020]
  ],
  Volkswagen: [
    ['Golf', 2000, 2024],
    ['Polo', 2009, 2024],
    ['Passat', 2000, 2024],
    ['Tiguan', 2007, 2024],
    ['Jetta', 2005, 2024],
    ['Touareg', 2002, 2024]
  ],
  BMW: [
    ['3 Series', 2005, 2024],
    ['5 Series', 2004, 2024],
    ['X3', 2010, 2024],
    ['X5', 2007, 2024],
    ['X1', 2009, 2024]
  ],
  'Mercedes-Benz': [
    ['C-Class', 2007, 2024],
    ['E-Class', 2005, 2024],
    ['GLC', 2015, 2024],
    ['GLE', 2015, 2024],
    ['A-Class', 2012, 2024]
  ],
  Kia: [
    ['Rio', 2011, 2024],
    ['Sportage', 2010, 2024],
    ['Ceed', 2007, 2024],
    ['K5', 2010, 2024],
    ['Sorento', 2009, 2024]
  ],
  Hyundai: [
    ['Solaris', 2011, 2024],
    ['Creta', 2016, 2024],
    ['Tucson', 2010, 2024],
    ['Elantra', 2006, 2024],
    ['Santa Fe', 2006, 2024]
  ],
  Ford: [
    ['Focus', 2005, 2024],
    ['Mondeo', 2007, 2024],
    ['Kuga', 2008, 2024],
    ['Fiesta', 2002, 2020],
    ['Explorer', 2011, 2024]
  ],
  Renault: [
    ['Logan', 2004, 2024],
    ['Duster', 2010, 2024],
    ['Sandero', 2009, 2024],
    ['Kaptur', 2016, 2024],
    ['Arkana', 2019, 2024]
  ],
  Nissan: [
    ['Almera', 2012, 2018],
    ['Qashqai', 2007, 2024],
    ['X-Trail', 2007, 2024],
    ['Juke', 2011, 2024],
    ['Note', 2005, 2017]
  ],
  Skoda: [
    ['Octavia', 2004, 2024],
    ['Rapid', 2012, 2024],
    ['Kodiaq', 2017, 2024],
    ['Superb', 2008, 2024],
    ['Fabia', 2007, 2024]
  ],
  Mazda: [
    ['3', 2004, 2024],
    ['6', 2008, 2024],
    ['CX-5', 2012, 2024],
    ['CX-7', 2007, 2018],
    ['MX-5', 2005, 2024]
  ],
  Audi: [
    ['A3', 2003, 2024],
    ['A4', 2004, 2024],
    ['A6', 2004, 2024],
    ['Q5', 2008, 2024],
    ['Q7', 2006, 2024]
  ],
  Honda: [
    ['Civic', 2005, 2024],
    ['Accord', 2003, 2024],
    ['CR-V', 2007, 2024],
    ['Jazz', 2002, 2020],
    ['Pilot', 2008, 2024]
  ],
  Mitsubishi: [
    ['Lancer', 2003, 2017],
    ['Outlander', 2006, 2024],
    ['ASX', 2010, 2024],
    ['Pajero', 2000, 2021],
    ['Eclipse Cross', 2018, 2024]
  ],
  Peugeot: [
    ['308', 2007, 2024],
    ['408', 2012, 2024],
    ['2008', 2013, 2024],
    ['3008', 2009, 2024],
    ['508', 2010, 2024]
  ],
  Citroen: [
    ['C4', 2004, 2024],
    ['C5', 2001, 2018],
    ['C3', 2002, 2024],
    ['Berlingo', 2002, 2024],
    ['C4 Picasso', 2006, 2022]
  ],
  Opel: [
    ['Astra', 2004, 2024],
    ['Corsa', 2006, 2024],
    ['Insignia', 2008, 2022],
    ['Mokka', 2012, 2024],
    ['Zafira', 2005, 2019]
  ],
  Chevrolet: [
    ['Cruze', 2009, 2016],
    ['Aveo', 2003, 2012],
    ['Captiva', 2006, 2018],
    ['Lacetti', 2003, 2013],
    ['Orlando', 2011, 2018]
  ],
  Subaru: [
    ['Forester', 2002, 2024],
    ['Impreza', 2000, 2024],
    ['Outback', 2003, 2024],
    ['Legacy', 2003, 2024],
    ['XV', 2012, 2024]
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
  'Выхлопная система',
  'Рулевое управление',
  'Салон'
];

const PROVIDERS = [
  { name: 'ООО "Деталь-Плюс"', address: 'г. Москва, ул. Промышленная, д. 15', phone: '+7 (495) 123-45-67' },
  { name: 'ИП Иванов А.С.', address: 'г. Санкт-Петербург, пр. Невский, д. 42', phone: '+7 (812) 234-56-78' },
  { name: 'ЗАО "ТехноКом"', address: 'г. Екатеринбург, ул. Машиностроителей, д. 8', phone: '+7 (343) 345-67-89' },
  { name: 'ООО "Ресурс-Снаб"', address: 'г. Казань, ул. Техническая, д. 22', phone: '+7 (843) 456-78-90' },
  { name: 'ООО "АвтоМаг"', address: 'г. Нижний Новгород, ул. Автомобильная, д. 12', phone: '+7 (831) 567-89-01' },
  { name: 'ИП Петров В.В.', address: 'г. Самара, ул. Гаражная, д. 7', phone: '+7 (846) 678-90-12' },
  { name: 'ООО "Запчасти-Центр"', address: 'г. Новосибирск, ул. Станционная, д. 31', phone: '+7 (383) 789-01-23' },
  { name: 'ООО "ТурбоДеталь"', address: 'г. Челябинск, пр. Ленина, д. 88', phone: '+7 (351) 890-12-34' },
  { name: 'ИП Сидоров С.С.', address: 'г. Ростов-на-Дону, ул. Механическая, д. 19', phone: '+7 (863) 012-34-56' },
  { name: 'ЗАО "МоторСнаб"', address: 'г. Пермь, ул. Промышленная, д. 44', phone: '+7 (342) 123-45-67' },
  { name: 'ООО "Евро-Авто"', address: 'г. Воронеж, ул. Кольцовская, д. 21', phone: '+7 (473) 234-56-78' },
  { name: 'ООО "ПартсЛэнд"', address: 'г. Краснодар, ул. Северная, д. 60', phone: '+7 (861) 345-67-89' },
  { name: 'ИП Кузнецов А.А.', address: 'г. Уфа, ул. Автомобилистов, д. 5', phone: '+7 (347) 456-78-90' },
  { name: 'ООО "АвтоТрейд"', address: 'г. Волгоград, ул. Рабочая, д. 18', phone: '+7 (844) 567-89-01' },
  { name: 'ООО "ГлобалПартс"', address: 'г. Красноярск, ул. Машиностроителей, д. 33', phone: '+7 (391) 678-90-12' }
];

const BRAND_GROUPS = {
  VAG: ['Volkswagen', 'Skoda', 'Audi'],
  Japanese: ['Toyota', 'Honda', 'Mazda', 'Subaru', 'Mitsubishi', 'Nissan'],
  Korean: ['Kia', 'Hyundai'],
  French: ['Renault', 'Peugeot', 'Citroen'],
  German: ['BMW', 'Mercedes-Benz', 'Opel'],
  Domestic: ['Lada'],
  American: ['Ford', 'Chevrolet', 'Opel'],
  Mixed: ['Toyota', 'Volkswagen', 'Kia', 'Hyundai', 'Renault', 'Nissan']
};

const BRAND_CODES = {
  Gates: 'GATES',
  Contitech: 'CONTI',
  Dayco: 'DAYCO',
  Continental: 'CONTI',
  INA: 'INA',
  SKF: 'SKF',
  Elring: 'ELRING',
  'Victor Reinz': 'VR',
  Febi: 'FEBI',
  Ajusa: 'AJUSA',
  Payen: 'PAYEN',
  Goetze: 'GOETZE',
  Krauf: 'KRAUF',
  Aisin: 'AISIN',
  Pierburg: 'PIERBURG',
  Metzger: 'METZGER',
  Brembo: 'BREMBO',
  TRW: 'TRW',
  ATE: 'ATE',
  Bosch: 'BOSCH',
  Textar: 'TEXTAR',
  Ferodo: 'FERODO',
  Zimmermann: 'ZIMMER',
  NK: 'NK',
  KYB: 'KYB',
  Monroe: 'MONROE',
  Sachs: 'SACHS',
  Bilstein: 'BILSTEIN',
  'Lemförder': 'LEMF',
  Meyle: 'MEYLE',
  GKN: 'GKN',
  Optimal: 'OPTIMAL',
  SNR: 'SNR',
  MANN: 'MANN',
  Mahle: 'MAHLE',
  KNECHT: 'KNECHT',
  Purflux: 'PURFLUX',
  Filtron: 'FILTRON',
  Corteco: 'CORTECO',
  NGK: 'NGK',
  Denso: 'DENSO',
  Beru: 'BERU',
  Champion: 'CHAMP',
  Brisk: 'BRISK',
  Varta: 'VARTA',
  Exide: 'EXIDE',
  Moll: 'MOLL',
  Yuasa: 'YUASA',
  Delkor: 'DELKOR',
  Hella: 'HELLA',
  Valeo: 'VALEO',
  'HC-Cargo': 'HCCARGO',
  TYC: 'TYC',
  Klokkerholm: 'KLOKK',
  Polcar: 'POLCAR',
  'Van Wezel': 'VANWEZEL',
  Alkar: 'ALKAR',
  LUK: 'LUK',
  Exedy: 'EXEDY',
  Castrol: 'CASTROL',
  Mobil: 'MOBIL',
  Shell: 'SHELL',
  'Liqui Moly': 'LIQUI',
  Total: 'TOTAL',
  Motul: 'MOTUL',
  Elf: 'ELF',
  CoolStream: 'COOLSTREAM',
  Felix: 'FELIX',
  Mannol: 'MANNOL',
  Ravenol: 'RAVENOL',
  Sintec: 'SINTEC',
  Totachi: 'TOTACHI',
  Nissens: 'NISSENS',
  Hepu: 'HEPU',
  Graf: 'GRAF',
  Bosal: 'BOSAL',
  Walker: 'WALKER',
  Klarius: 'KLARIUS',
  Polmostrow: 'POLMOSTROW',
  IMASAF: 'IMASAF',
  Magnaflow: 'MAGNAFLOW',
  ZF: 'ZF',
  NSK: 'NSK',
  Sasic: 'SASIC',
  Lada: 'LADA',
  Rival: 'RIVAL',
  Touran: 'TOURAN',
  Frogum: 'FROGUM',
  Autoprofi: 'AUTOPROFI',
  Bort: 'BORT'
};

const CATEGORY_CODES = {
  'Двигатель': 'DV',
  'Тормозная система': 'BR',
  'Подвеска': 'SU',
  'Фильтры': 'FL',
  'Электрика': 'EL',
  'Кузов': 'KU',
  'Трансмиссия': 'TR',
  'Масла и жидкости': 'OL',
  'Охлаждение': 'CO',
  'Выхлопная система': 'EX',
  'Рулевое управление': 'RU',
  'Салон': 'IN'
};

const LEGACY_DELIVERIES = [
  { provider: 'ООО "Деталь-Плюс"', item: 'RG-5PK1075', date: '2025-01-10', qty: 50, price: 1200.0 },
  { provider: 'ИП Иванов А.С.', item: 'FM-W914/2', date: '2025-01-15', qty: 100, price: 320.5 },
  { provider: 'ООО "Деталь-Плюс"', item: 'SV-BKR6E', date: '2025-01-20', qty: 200, price: 180.0 },
  { provider: 'ЗАО "ТехноКом"', item: 'TP-P68035', date: '2025-02-05', qty: 20, price: 2150.0 },
  { provider: 'ИП Иванов А.С.', item: 'RG-5PK1075', date: '2025-02-10', qty: 30, price: 1150.0 }
];

// ---------------------------------------------------------------------------
// Флагманские детали: ручные названия, артикулы, диапазоны цен и совместимость.
// ---------------------------------------------------------------------------

const FLAGSHIP_ITEMS = [
  { name: 'Фильтр масляный MANN W914/2', number: 'FM-W914/2', category: 'Фильтры', priceRange: [350, 1800], compat: ['Volkswagen Golf', 'Volkswagen Polo', 'Skoda Octavia', 'Audi A3'] },
  { name: 'Фильтр масляный MANN HU 719/7 x', number: 'MANN-HU7197X', category: 'Фильтры', priceRange: [400, 2100], compat: ['BMW 3 Series', 'BMW 5 Series', 'BMW X3', 'Mercedes-Benz C-Class'] },
  { name: 'Фильтр масляный Bosch 0 451 103 353', number: 'BOSCH-0451103353', category: 'Фильтры', priceRange: [380, 1900], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Civic', 'Honda Accord'] },
  { name: 'Фильтр воздушный Mahle OC 470', number: 'MAHLE-OC470', category: 'Фильтры', priceRange: [450, 2400], compat: ['Volkswagen Golf', 'Skoda Octavia', 'Audi A4', 'Audi A6'] },
  { name: 'Фильтр салонный KNECHT OC 467', number: 'KNECHT-OC467', category: 'Фильтры', priceRange: [500, 2600], compat: ['BMW 3 Series', 'BMW X3', 'Mercedes-Benz C-Class', 'Mercedes-Benz GLC'] },

  { name: 'Ремень ГРМ Gates 5521XS', number: 'GATES-5521XS', category: 'Двигатель', priceRange: [900, 4500], compat: ['Volkswagen Golf', 'Audi A3', 'Skoda Octavia', 'Skoda Superb'] },
  { name: 'Ремень ГРМ GATES 5PK1075', number: 'RG-5PK1075', category: 'Двигатель', priceRange: [700, 3800], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Accord', 'Honda Civic'] },
  { name: 'Ремень ГРМ Contitech CT881K1', number: 'CONTI-CT881K1', category: 'Двигатель', priceRange: [1100, 5200], compat: ['Renault Logan', 'Renault Duster', 'Peugeot 308', 'Citroen C4'] },
  { name: 'Ремень ГРМ Dayco 94895', number: 'DAYCO-94895', category: 'Двигатель', priceRange: [950, 4800], compat: ['Ford Focus', 'Ford Mondeo', 'Chevrolet Cruze', 'Opel Astra'] },
  { name: 'Прокладка ГБЦ Elring 123.456', number: 'ELRING-123456', category: 'Двигатель', priceRange: [1200, 7000], compat: ['BMW 3 Series', 'BMW 5 Series', 'Opel Astra', 'Opel Insignia'] },
  { name: 'Натяжитель цепи INA 551 0006 10', number: 'INA-551000610', category: 'Двигатель', priceRange: [1500, 8500], compat: ['Mercedes-Benz C-Class', 'Mercedes-Benz E-Class', 'Audi A4', 'Audi A6'] },

  { name: 'Колодки тормозные передние Brembo P68035', number: 'TP-P68035', category: 'Тормозная система', priceRange: [1500, 9500], compat: ['Volkswagen Golf', 'Skoda Octavia', 'Audi A3', 'Audi A4'] },
  { name: 'Колодки тормозные передние TRW GDB1330', number: 'TRW-GDB1330', category: 'Тормозная система', priceRange: [1300, 8500], compat: ['BMW 3 Series', 'BMW X3', 'Mercedes-Benz C-Class', 'Mercedes-Benz GLC'] },
  { name: 'Колодки тормозные передние ATE 13.0460-7117.2', number: 'ATE-13046071172', category: 'Тормозная система', priceRange: [1400, 9000], compat: ['Toyota Camry', 'Toyota RAV4', 'Honda CR-V', 'Nissan Qashqai'] },
  { name: 'Колодки тормозные передние Bosch 0 986 494 005', number: 'BOSCH-0986494005', category: 'Тормозная система', priceRange: [1200, 8000], compat: ['Kia Rio', 'Hyundai Solaris', 'Kia Ceed', 'Hyundai Creta'] },
  { name: 'Диск тормозной передний Brembo 09.9772.11', number: 'BREMBO-09977211', category: 'Тормозная система', priceRange: [2500, 14000], compat: ['Volkswagen Passat', 'Audi A4', 'Skoda Superb', 'Skoda Octavia'] },
  { name: 'Диск тормозной передний TRW DF4186', number: 'TRW-DF4186', category: 'Тормозная система', priceRange: [2200, 12000], compat: ['Ford Focus', 'Ford Kuga', 'Mazda 3', 'Mazda 6'] },

  { name: 'Амортизатор передний KYB 333504', number: 'KYB-333504', category: 'Подвеска', priceRange: [1800, 12000], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Accord', 'Honda Civic'] },
  { name: 'Амортизатор передний KYB 341147', number: 'KYB-341147', category: 'Подвеска', priceRange: [1700, 11000], compat: ['Kia Rio', 'Hyundai Solaris', 'Hyundai Creta', 'Kia Ceed'] },
  { name: 'Амортизатор передний Monroe G16318', number: 'MONROE-G16318', category: 'Подвеска', priceRange: [1900, 13000], compat: ['Ford Focus', 'Ford Mondeo', 'Volkswagen Golf', 'Skoda Octavia'] },
  { name: 'Амортизатор передний Sachs 313 400', number: 'SACHS-313400', category: 'Подвеска', priceRange: [2000, 14000], compat: ['BMW 3 Series', 'BMW 5 Series', 'Mercedes-Benz C-Class', 'Mercedes-Benz E-Class'] },
  { name: 'Шаровая опора Lemförder 27031 01', number: 'LEMF-2703101', category: 'Подвеска', priceRange: [600, 4200], compat: ['Volkswagen Golf', 'Skoda Octavia', 'Audi A3', 'Audi A4'] },
  { name: 'Шаровая опора SKF VKDS 311002', number: 'SKF-VKDS311002', category: 'Подвеска', priceRange: [550, 4000], compat: ['Renault Logan', 'Renault Duster', 'Nissan Qashqai', 'Nissan Almera'] },

  { name: 'Свеча зажигания NGK BKR6E', number: 'SV-BKR6E', category: 'Электрика', priceRange: [220, 1600], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Civic', 'Honda Accord'] },
  { name: 'Свеча зажигания NGK IZFR6K11', number: 'NGK-IZFR6K11', category: 'Электрика', priceRange: [450, 2200], compat: ['Honda Accord', 'Honda CR-V', 'Subaru Forester', 'Subaru Impreza'] },
  { name: 'Свеча зажигания Bosch FR7DC+', number: 'BOSCH-FR7DCPLUS', category: 'Электрика', priceRange: [250, 1800], compat: ['Volkswagen Golf', 'Audi A3', 'Skoda Octavia', 'Skoda Rapid'] },
  { name: 'Свеча зажигания Denso IK20', number: 'DENSO-IK20', category: 'Электрика', priceRange: [400, 2100], compat: ['Mazda 3', 'Mazda 6', 'Mazda CX-5', 'Subaru XV'] },
  { name: 'Аккумулятор Varta Blue Dynamic D24', number: 'VARTA-D24', category: 'Электрика', priceRange: [5000, 18000], compat: ['Toyota Camry', 'Volkswagen Passat', 'Skoda Octavia', 'Audi A4'] },
  { name: 'Аккумулятор Bosch S4 005', number: 'BOSCH-S4005', category: 'Электрика', priceRange: [4800, 17000], compat: ['BMW 3 Series', 'Mercedes-Benz C-Class', 'Audi A4', 'Audi A6'] },
  { name: 'Генератор Hella 8EL 012 426-001', number: 'HELLA-8EL012426001', category: 'Электрика', priceRange: [8000, 25000], compat: ['Volkswagen Golf', 'Audi A3', 'Skoda Octavia', 'Skoda Superb'] },

  { name: 'Моторное масло Castrol EDGE 5W-30 4л', number: 'CASTROL-EDGE5W30', category: 'Масла и жидкости', priceRange: [2200, 8000], compat: ['Volkswagen Golf', 'BMW 3 Series', 'Audi A4', 'Skoda Octavia'] },
  { name: 'Моторное масло Mobil 1 5W-40 4л', number: 'MOBIL1-5W40', category: 'Масла и жидкости', priceRange: [2400, 8500], compat: ['Toyota Camry', 'Honda Accord', 'Nissan Qashqai', 'Mazda 6'] },
  { name: 'Моторное масло Shell Helix Ultra 5W-40 4л', number: 'SHELL-HX8-5W40', category: 'Масла и жидкости', priceRange: [2100, 7800], compat: ['Kia Rio', 'Hyundai Solaris', 'Renault Logan', 'Lada Vesta'] },
  { name: 'Моторное масло Liqui Moly Top Tec 4100 5W-40 5л', number: 'LIQUI-TOPTEC4100', category: 'Масла и жидкости', priceRange: [3000, 11000], compat: ['BMW 5 Series', 'Mercedes-Benz E-Class', 'Audi A6', 'Audi A4'] },

  { name: 'Радиатор охлаждения Nissens 64316', number: 'NISSENS-64316', category: 'Охлаждение', priceRange: [4000, 22000], compat: ['Volkswagen Golf', 'Skoda Octavia', 'Audi A3', 'Audi A4'] },
  { name: 'Радиатор охлаждения Denso DRM32035', number: 'DENSO-DRM32035', category: 'Охлаждение', priceRange: [4500, 24000], compat: ['Toyota Corolla', 'Toyota RAV4', 'Honda CR-V', 'Nissan Qashqai'] },
  { name: 'Водяной насос Gates WP0157', number: 'GATES-WP0157', category: 'Охлаждение', priceRange: [1800, 9500], compat: ['Ford Focus', 'Ford Mondeo', 'Mazda 3', 'Mazda 6'] },
  { name: 'Патрубок радиатора Gates 05-2255', number: 'GATES-052255', category: 'Охлаждение', priceRange: [500, 3200], compat: ['Renault Logan', 'Renault Duster', 'Nissan Almera', 'Nissan Qashqai'] },

  { name: 'Сцепление комплект Sachs 3000 951 001', number: 'SACHS-3000951001', category: 'Трансмиссия', priceRange: [5000, 26000], compat: ['Volkswagen Golf', 'Audi A3', 'Skoda Octavia', 'Skoda Superb'] },
  { name: 'Сцепление комплект LUK 624 3420 00', number: 'LUK-624342000', category: 'Трансмиссия', priceRange: [4800, 25000], compat: ['Ford Focus', 'Ford Kuga', 'Ford Mondeo', 'Mazda 3'] },
  { name: 'ШРУС наружный SKF VKJA 3011', number: 'SKF-VKJA3011', category: 'Трансмиссия', priceRange: [1500, 9000], compat: ['Renault Logan', 'Renault Sandero', 'Nissan Qashqai', 'Nissan Almera'] },
  { name: 'Масло АКПП Aisin ATF 1л', number: 'AISIN-ATF1L', category: 'Трансмиссия', priceRange: [700, 3500], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Accord', 'Honda Civic'] },

  { name: 'Глушитель задний Bosal 233-925', number: 'BOSAL-233925', category: 'Выхлопная система', priceRange: [2500, 12000], compat: ['Volkswagen Golf', 'Skoda Octavia', 'Audi A3', 'Audi A4'] },
  { name: 'Катализатор Walker 93234', number: 'WALKER-93234', category: 'Выхлопная система', priceRange: [6000, 28000], compat: ['Ford Focus', 'Ford Mondeo', 'Mazda 3', 'Mazda 6'] },
  { name: 'Прокладка глушителя Bosal 256-833', number: 'BOSAL-256833', category: 'Выхлопная система', priceRange: [300, 1500], compat: ['Renault Logan', 'Renault Duster', 'Peugeot 308', 'Citroen C4'] },
  { name: 'Труба выхлопная Walker 48232', number: 'WALKER-48232', category: 'Выхлопная система', priceRange: [1800, 9000], compat: ['Kia Rio', 'Hyundai Solaris', 'Chevrolet Cruze', 'Opel Astra'] },

  { name: 'Рейка рулевая ZF 8001 500 001', number: 'ZF-8001500001', category: 'Рулевое управление', priceRange: [12000, 35000], compat: ['BMW 3 Series', 'BMW 5 Series', 'Mercedes-Benz C-Class', 'Mercedes-Benz E-Class'] },
  { name: 'Тяга рулевая Lemförder 27031 02', number: 'LEMF-2703102', category: 'Рулевое управление', priceRange: [600, 3500], compat: ['Volkswagen Golf', 'Audi A3', 'Skoda Octavia', 'Skoda Rapid'] },
  { name: 'Наконечник рулевой TRW JTE177', number: 'TRW-JTE177', category: 'Рулевое управление', priceRange: [500, 3000], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Accord', 'Honda Civic'] },
  { name: 'Насос ГУР ZF 7691 955 060', number: 'ZF-7691955060', category: 'Рулевое управление', priceRange: [8000, 28000], compat: ['BMW X3', 'BMW X5', 'Mercedes-Benz GLC', 'Mercedes-Benz GLE'] },

  { name: 'Бампер передний TYC 310-0061', number: 'TYC-3100061', category: 'Кузов', priceRange: [4000, 18000], compat: ['Volkswagen Polo', 'Skoda Rapid', 'Audi A3', 'Skoda Octavia'] },
  { name: 'Крыло переднее TYC 310-0062', number: 'TYC-3100062', category: 'Кузов', priceRange: [2500, 12000], compat: ['Kia Rio', 'Hyundai Solaris', 'Kia Ceed', 'Hyundai Creta'] },
  { name: 'Капот TYC 310-0063', number: 'TYC-3100063', category: 'Кузов', priceRange: [6000, 22000], compat: ['Toyota Camry', 'Toyota Corolla', 'Honda Accord', 'Honda Civic'] },
  { name: 'Зеркало боковое TYC 310-0064', number: 'TYC-3100064', category: 'Кузов', priceRange: [1500, 8000], compat: ['Ford Focus', 'Ford Kuga', 'Mazda 3', 'Mazda 6'] },

  { name: 'Коврики салонные резиновые', number: 'LADA-MATS-01', category: 'Салон', priceRange: [800, 3500], compat: ['Lada Granta', 'Lada Vesta', 'Lada Largus', 'Lada Kalina'] },
  { name: 'Чехлы на сиденья универсальные', number: 'UNIVERSAL-COVERS-01', category: 'Салон', priceRange: [1200, 5000], compat: ['Lada Granta', 'Renault Logan', 'Kia Rio', 'Hyundai Solaris'] }
];

// ---------------------------------------------------------------------------
// Шаблоны для программной генерации ~250 деталей.
// ---------------------------------------------------------------------------

const TEMPLATES = [
  { cat: 'Двигатель', name: 'Ремень ГРМ', brands: ['Gates', 'Contitech', 'Dayco', 'Continental', 'INA', 'SKF'], priceRange: [800, 6000], count: 6 },
  { cat: 'Двигатель', name: 'Прокладка ГБЦ', brands: ['Elring', 'Victor Reinz', 'Febi', 'Ajusa', 'Payen', 'Goetze'], priceRange: [1200, 9500], count: 6 },
  { cat: 'Двигатель', name: 'Масляный насос', brands: ['Krauf', 'Febi', 'SKF', 'Aisin', 'Pierburg', 'Metzger'], priceRange: [1800, 12000], count: 6 },
  { cat: 'Двигатель', name: 'Натяжитель цепи', brands: ['INA', 'Febi', 'SKF', 'Gates', 'Sachs', 'Contitech'], priceRange: [1200, 8000], count: 6 },

  { cat: 'Тормозная система', name: 'Колодки тормозные передние', brands: ['Brembo', 'TRW', 'ATE', 'Bosch', 'Textar', 'Ferodo'], priceRange: [1200, 12000], count: 6 },
  { cat: 'Тормозная система', name: 'Диск тормозной передний', brands: ['Brembo', 'TRW', 'ATE', 'Bosch', 'Zimmermann', 'Textar'], priceRange: [1800, 18000], count: 6 },
  { cat: 'Тормозная система', name: 'Суппорт тормозной', brands: ['Brembo', 'TRW', 'ATE', 'Bosch', 'Febi', 'NK'], priceRange: [3000, 25000], count: 6 },
  { cat: 'Тормозная система', name: 'Датчик ABS', brands: ['Bosch', 'TRW', 'ATE', 'Hella', 'Valeo', 'Febi'], priceRange: [800, 6000], count: 6 },

  { cat: 'Подвеска', name: 'Амортизатор передний', brands: ['KYB', 'Monroe', 'Sachs', 'Bilstein', 'Febi', 'SKF'], priceRange: [1500, 14000], count: 6 },
  { cat: 'Подвеска', name: 'Шаровая опора', brands: ['Lemförder', 'SKF', 'Febi', 'TRW', 'Meyle', 'Sachs'], priceRange: [500, 4500], count: 6 },
  { cat: 'Подвеска', name: 'Сайлентблок', brands: ['Febi', 'Lemförder', 'SKF', 'Meyle', 'Sachs', 'TRW'], priceRange: [200, 3000], count: 6 },
  { cat: 'Подвеска', name: 'Ступица передняя', brands: ['SKF', 'Febi', 'GKN', 'Optimal', 'Meyle', 'SNR'], priceRange: [1800, 15000], count: 6 },

  { cat: 'Фильтры', name: 'Фильтр масляный', brands: ['MANN', 'Bosch', 'Mahle', 'KNECHT', 'Purflux', 'Filtron'], priceRange: [300, 2200], count: 6 },
  { cat: 'Фильтры', name: 'Фильтр воздушный', brands: ['MANN', 'Bosch', 'Mahle', 'KNECHT', 'Filtron', 'Purflux'], priceRange: [400, 3500], count: 6 },
  { cat: 'Фильтры', name: 'Фильтр салонный', brands: ['MANN', 'Bosch', 'Mahle', 'KNECHT', 'Filtron', 'Corteco'], priceRange: [350, 2800], count: 6 },
  { cat: 'Фильтры', name: 'Фильтр топливный', brands: ['MANN', 'Bosch', 'Mahle', 'KNECHT', 'Filtron', 'Corteco'], priceRange: [500, 4500], count: 6 },

  { cat: 'Электрика', name: 'Свеча зажигания', brands: ['NGK', 'Denso', 'Bosch', 'Beru', 'Champion', 'Brisk'], priceRange: [200, 2200], count: 6 },
  { cat: 'Электрика', name: 'Аккумулятор', brands: ['Varta', 'Bosch', 'Exide', 'Moll', 'Yuasa', 'Delkor'], priceRange: [4500, 22000], count: 6 },
  { cat: 'Электрика', name: 'Генератор', brands: ['Hella', 'Bosch', 'Valeo', 'Denso', 'HC-Cargo', 'Valeo'], priceRange: [7000, 30000], count: 6 },
  { cat: 'Электрика', name: 'Датчик кислорода', brands: ['Bosch', 'NGK', 'Denso', 'Valeo', 'Hella', 'Febi'], priceRange: [1500, 12000], count: 6 },

  { cat: 'Кузов', name: 'Бампер передний', brands: ['TYC', 'Valeo', 'Febi', 'Klokkerholm', 'Polcar', 'Van Wezel'], priceRange: [4000, 20000], count: 6 },
  { cat: 'Кузов', name: 'Крыло переднее', brands: ['TYC', 'Valeo', 'Febi', 'Klokkerholm', 'Polcar', 'Van Wezel'], priceRange: [2500, 12000], count: 6 },
  { cat: 'Кузов', name: 'Зеркало боковое', brands: ['TYC', 'Valeo', 'Febi', 'Alkar', 'Polcar', 'Van Wezel'], priceRange: [1500, 8000], count: 6 },

  { cat: 'Трансмиссия', name: 'Сцепление комплект', brands: ['Sachs', 'LUK', 'Valeo', 'Exedy', 'Aisin', 'Febi'], priceRange: [4000, 35000], count: 6 },
  { cat: 'Трансмиссия', name: 'ШРУС наружный', brands: ['SKF', 'GKN', 'Febi', 'Meyle', 'Optimal', 'SNR'], priceRange: [1200, 10000], count: 6 },
  { cat: 'Трансмиссия', name: 'Пыльник ШРУСа', brands: ['Febi', 'SKF', 'Meyle', 'Optimal', 'SNR', 'GKN'], priceRange: [250, 2500], count: 6 },

  { cat: 'Масла и жидкости', name: 'Моторное масло 5W-30', brands: ['Castrol', 'Mobil', 'Shell', 'Liqui Moly', 'Total', 'Motul'], priceRange: [2000, 9000], count: 6 },
  { cat: 'Масла и жидкости', name: 'Моторное масло 5W-40', brands: ['Castrol', 'Mobil', 'Shell', 'Liqui Moly', 'Elf', 'Motul'], priceRange: [2100, 9500], count: 6 },
  { cat: 'Масла и жидкости', name: 'Антифриз', brands: ['CoolStream', 'Felix', 'Mannol', 'Ravenol', 'Sintec', 'Totachi'], priceRange: [400, 3500], count: 6 },

  { cat: 'Охлаждение', name: 'Радиатор охлаждения', brands: ['Nissens', 'Denso', 'Valeo', 'Mahle', 'Hella', 'Febi'], priceRange: [3500, 25000], count: 6 },
  { cat: 'Охлаждение', name: 'Патрубок радиатора', brands: ['Gates', 'Dayco', 'Febi', 'Valeo', 'SKF', 'Meyle'], priceRange: [400, 3500], count: 6 },
  { cat: 'Охлаждение', name: 'Водяной насос', brands: ['Gates', 'SKF', 'Aisin', 'Febi', 'Hepu', 'Graf'], priceRange: [1500, 10000], count: 6 },

  { cat: 'Выхлопная система', name: 'Глушитель задний', brands: ['Bosal', 'Walker', 'Febi', 'Klarius', 'Polmostrow', 'IMASAF'], priceRange: [2500, 15000], count: 6 },
  { cat: 'Выхлопная система', name: 'Катализатор', brands: ['Walker', 'Bosal', 'Febi', 'Klarius', 'Magnaflow', 'IMASAF'], priceRange: [5000, 30000], count: 6 },
  { cat: 'Выхлопная система', name: 'Прокладка глушителя', brands: ['Bosal', 'Walker', 'Febi', 'Elring', 'Payen', 'Victor Reinz'], priceRange: [250, 1800], count: 6 },

  { cat: 'Рулевое управление', name: 'Рейка рулевая', brands: ['ZF', 'Febi', 'Meyle', 'TRW', 'SKF', 'NSK'], priceRange: [9000, 35000], count: 6 },
  { cat: 'Рулевое управление', name: 'Тяга рулевая', brands: ['Lemförder', 'TRW', 'Febi', 'SKF', 'Meyle', 'Sasic'], priceRange: [500, 3500], count: 6 },
  { cat: 'Рулевое управление', name: 'Наконечник рулевой', brands: ['Lemförder', 'TRW', 'Febi', 'SKF', 'Meyle', 'Sasic'], priceRange: [450, 3200], count: 6 },

  { cat: 'Салон', name: 'Коврики салонные', brands: ['Lada', 'Rival', 'Touran', 'Frogum', 'Autoprofi', 'Bort'], priceRange: [600, 4500], count: 6 },
  { cat: 'Салон', name: 'Чехлы на сиденья', brands: ['Rival', 'Autoprofi', 'Bort', 'Touran', 'Frogum', 'Lada'], priceRange: [1200, 6000], count: 6 },
  { cat: 'Салон', name: 'Подлокотник', brands: ['Rival', 'Autoprofi', 'Bort', 'Touran', 'Frogum', 'Lada'], priceRange: [800, 4000], count: 6 }
];

// ---------------------------------------------------------------------------
// Генерация
// ---------------------------------------------------------------------------

const GRADE_DEFS = [
  { grade: 'OEM', weight: 0.1, score: 5, factor: 1.0 },
  { grade: 'Original', weight: 0.2, score: 4, factor: 0.75 },
  { grade: 'Premium', weight: 0.2, score: 3, factor: 0.6 },
  { grade: 'Analog', weight: 0.3, score: 2, factor: 0.4 },
  { grade: 'Economy', weight: 0.2, score: 1, factor: 0.25 }
];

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

const random = mulberry32(20260301);

function randomInt(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function pick(list) {
  return list[Math.floor(random() * list.length)];
}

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

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function pickGrade() {
  const r = random();
  let acc = 0;

  for (let i = 0; i < GRADE_DEFS.length; i += 1) {
    acc += GRADE_DEFS[i].weight;
    if (r <= acc) {
      return GRADE_DEFS[i];
    }
  }

  return GRADE_DEFS[GRADE_DEFS.length - 1];
}

function pickStock() {
  const r = random();

  if (r < 0.05) {
    return 0;
  }
  if (r < 0.2) {
    return randomInt(1, 2);
  }
  if (r < 0.6) {
    return randomInt(3, 15);
  }

  return randomInt(15, 200);
}

function pickDeliveryDays() {
  const r = random();

  if (r < 0.15) {
    return randomInt(1, 3);
  }
  if (r < 0.65) {
    return randomInt(4, 7);
  }

  return randomInt(8, 14);
}

// ---------------------------------------------------------------------------
// MySQL seed
// ---------------------------------------------------------------------------

async function ensureBrand(connection, name) {
  const [rows] = await connection.query(
    'SELECT brand_id FROM car_brands WHERE name = ? LIMIT 1',
    [name]
  );

  if (rows.length > 0) {
    return rows[0].brand_id;
  }

  const [result] = await connection.execute(
    'INSERT INTO car_brands (name) VALUES (?)',
    [name]
  );

  return result.insertId;
}

async function ensureCategory(connection, name) {
  const [rows] = await connection.query(
    'SELECT category_id FROM categories WHERE name = ? LIMIT 1',
    [name]
  );

  if (rows.length > 0) {
    return rows[0].category_id;
  }

  const [result] = await connection.execute(
    'INSERT INTO categories (name) VALUES (?)',
    [name]
  );

  return result.insertId;
}

async function ensureModel(connection, brandId, name, yearFrom, yearTo) {
  const [rows] = await connection.query(
    'SELECT model_id FROM car_models WHERE brand_id = ? AND name = ? LIMIT 1',
    [brandId, name]
  );

  if (rows.length > 0) {
    return rows[0].model_id;
  }

  const [result] = await connection.execute(
    'INSERT INTO car_models (brand_id, name, year_from, year_to) VALUES (?, ?, ?, ?)',
    [brandId, name, yearFrom, yearTo]
  );

  return result.insertId;
}

async function ensureProvider(connection, provider) {
  const [rows] = await connection.query(
    'SELECT p_user_ID FROM provider WHERE p_name = ? LIMIT 1',
    [provider.name]
  );

  if (rows.length > 0) {
    return rows[0].p_user_ID;
  }

  const [result] = await connection.execute(
    'INSERT INTO provider (p_name, p_address, p_phone) VALUES (?, ?, ?)',
    [provider.name, provider.address, provider.phone]
  );

  return result.insertId;
}

async function ensureItem(connection, name, number, categoryId) {
  const [rows] = await connection.query(
    'SELECT i_item_ID FROM items WHERE i_number = ? LIMIT 1',
    [number]
  );

  if (rows.length > 0) {
    await connection.execute('UPDATE items SET category_id = ? WHERE i_item_ID = ?', [
      categoryId,
      rows[0].i_item_ID
    ]);
    return rows[0].i_item_ID;
  }

  const [result] = await connection.execute(
    'INSERT INTO items (i_name, i_number, category_id) VALUES (?, ?, ?)',
    [name, number, categoryId]
  );

  return result.insertId;
}

async function clearData(connection) {
  await connection.query('DELETE FROM order_items');
  await connection.query('DELETE FROM orders');
  await connection.query('DELETE FROM cart_items');
  await connection.query('DELETE FROM part_offers');
  await connection.query('DELETE FROM item_compatibility');
  await connection.query('DELETE FROM price_history');
  await connection.query('DELETE FROM deliveries');
  await connection.query('DELETE FROM items');
  await connection.query('DELETE FROM car_models');
  await connection.query('DELETE FROM car_brands');
  await connection.query('DELETE FROM categories');
  await connection.query('DELETE FROM provider');
}

async function countRows(connection, table) {
  const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM ${table}`);
  return Number(rows[0].count);
}

async function runSeed() {
  return withTransaction(async (connection) => {
    if (RESET) {
      await clearData(connection);
    }

    const brandIdByName = {};
    const modelIdByName = {};
    const categoryIdByName = {};
    const providerIdByName = {};
    const usedNumbers = {};
    const allItems = [];

    for (const name of BRANDS) {
      brandIdByName[name] = await ensureBrand(connection, name);
    }

    for (const brandName of Object.keys(MODELS)) {
      for (const model of MODELS[brandName]) {
        const modelId = await ensureModel(
          connection,
          brandIdByName[brandName],
          model[0],
          model[1],
          model[2]
        );
        modelIdByName[`${brandName} ${model[0]}`] = modelId;
      }
    }

    for (const name of CATEGORIES) {
      categoryIdByName[name] = await ensureCategory(connection, name);
    }

    for (const provider of PROVIDERS) {
      providerIdByName[provider.name] = await ensureProvider(connection, provider);
    }

    const [providerRows] = await connection.query(
      'SELECT p_user_ID FROM provider ORDER BY p_user_ID ASC'
    );
    const providerIds = providerRows.map((row) => row.p_user_ID);

    for (const item of FLAGSHIP_ITEMS) {
      const categoryId = categoryIdByName[item.category];
      const id = await ensureItem(connection, item.name, item.number, categoryId);
      usedNumbers[item.number] = true;

      const compatModels = item.compat.map((modelName) => {
        const modelId = modelIdByName[modelName];

        if (!modelId) {
          throw new Error(`Неизвестная модель в совместимости: ${modelName}`);
        }

        return modelId;
      });

      allItems.push({
        id: id,
        name: item.name,
        priceMin: item.priceRange[0],
        priceMax: item.priceRange[1],
        compatModels: compatModels
      });
    }

    let generatedSequence = 0;

    function uniqueNumber(base) {
      if (!usedNumbers[base]) {
        usedNumbers[base] = true;
        return base;
      }

      let suffix = 2;
      let candidate = `${base}-${suffix}`;

      while (usedNumbers[candidate]) {
        suffix += 1;
        candidate = `${base}-${suffix}`;
      }

      usedNumbers[candidate] = true;
      return candidate;
    }

    function buildGeneratedCompatibility() {
      const groupNames = Object.keys(BRAND_GROUPS);
      const groupCount = random() < 0.5 ? 1 : 2;
      const chosenGroups = shuffle(groupNames).slice(0, groupCount);
      const models = [];

      chosenGroups.forEach((groupName) => {
        const candidates = [];

        BRAND_GROUPS[groupName].forEach((brand) => {
          MODELS[brand].forEach((model) => {
            candidates.push(`${brand} ${model[0]}`);
          });
        });

        const take = groupCount === 1 ? 4 : randomInt(2, 4);
        shuffle(candidates)
          .slice(0, take)
          .forEach((modelName) => {
            if (models.indexOf(modelName) === -1) {
              models.push(modelName);
            }
          });
      });

      while (models.length < 4) {
        const brand = pick(BRANDS);
        const model = pick(MODELS[brand]);
        const modelName = `${brand} ${model[0]}`;

        if (models.indexOf(modelName) === -1) {
          models.push(modelName);
        }
      }

      return models.map((modelName) => {
        const modelId = modelIdByName[modelName];

        if (!modelId) {
          throw new Error(`Неизвестная модель: ${modelName}`);
        }

        return modelId;
      });
    }

    for (const template of TEMPLATES) {
      const categoryId = categoryIdByName[template.cat];
      const catCode = CATEGORY_CODES[template.cat];

      for (let i = 0; i < template.count; i += 1) {
        const brand = template.brands[i % template.brands.length];
        const brandCode = BRAND_CODES[brand];

        if (!brandCode) {
          throw new Error(`Неизвестный бренд: ${brand}`);
        }

        generatedSequence += 1;
        const baseNumber = `${brandCode}-${catCode}${String(generatedSequence).padStart(3, '0')}`;
        const number = uniqueNumber(baseNumber);
        const name = `${template.name} ${brand}`;

        const itemMin = template.priceRange[0];
        const itemMax = template.priceRange[1];
        const span = itemMax - itemMin;
        const priceMin = Math.round(itemMin + random() * span * 0.25);
        let priceMax = Math.round(priceMin + span * 0.35 + random() * span * 0.4);

        if (priceMax > itemMax) {
          priceMax = itemMax;
        }
        if (priceMax <= priceMin) {
          priceMax = Math.min(itemMax, priceMin + 100);
        }

        const id = await ensureItem(connection, name, number, categoryId);

        allItems.push({
          id: id,
          name: name,
          priceMin: priceMin,
          priceMax: priceMax,
          compatModels: buildGeneratedCompatibility()
        });
      }
    }

    for (const item of allItems) {
      for (const modelId of item.compatModels) {
        await connection.execute(
          'INSERT IGNORE INTO item_compatibility (item_id, model_id) VALUES (?, ?)',
          [item.id, modelId]
        );
      }
    }

    const outOfStockItemIds = {};
    let forcedOutOfStock = 0;

    allItems.forEach((item) => {
      if (forcedOutOfStock < 3 && item.name.indexOf('Аккумулятор') === 0) {
        outOfStockItemIds[item.id] = true;
        forcedOutOfStock += 1;
      }
    });

    allItems.forEach((item, index) => {
      if (index % 37 === 0) {
        outOfStockItemIds[item.id] = true;
      }
    });

    for (const item of allItems) {
      const count = randomInt(3, 6);
      const providers = shuffle(providerIds).slice(0, count);
      const grades = [];

      for (let i = 0; i < count; i += 1) {
        grades.push(pickGrade());
      }

      const uniqueGrades = [];
      grades.forEach((grade) => {
        if (uniqueGrades.indexOf(grade.grade) === -1) {
          uniqueGrades.push(grade.grade);
        }
      });

      if (count > 1 && uniqueGrades.length < 2) {
        const alternatives = GRADE_DEFS.filter((grade) => grade.grade !== grades[0].grade);
        grades[grades.length - 1] = pick(alternatives);
      }

      for (let index = 0; index < providers.length; index += 1) {
        const providerId = providers[index];
        const grade = grades[index];
        const jitter = 0.85 + random() * 0.3;
        let price = item.priceMax * grade.factor * jitter;

        if (price < item.priceMin) {
          price = item.priceMin;
        }
        if (price > item.priceMax) {
          price = item.priceMax;
        }

        await connection.execute(
          'INSERT INTO part_offers (item_id, provider_id, price, quality_grade, quality_score, stock, delivery_days) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            item.id,
            providerId,
            roundMoney(price),
            grade.grade,
            grade.score,
            outOfStockItemIds[item.id] ? 0 : pickStock(),
            pickDeliveryDays()
          ]
        );
      }
    }

    const deliveryCount = await countRows(connection, 'deliveries');

    if (deliveryCount === 0) {
      for (const row of LEGACY_DELIVERIES) {
        const providerId = providerIdByName[row.provider];
        const [itemRows] = await connection.query(
          'SELECT i_item_ID FROM items WHERE i_number = ? LIMIT 1',
          [row.item]
        );

        if (!providerId || itemRows.length === 0) {
          throw new Error(`Не найдены ссылки для поставки ${row.item}`);
        }

        await connection.execute(
          'INSERT INTO deliveries (d_provider_ID, d_item_ID, d_date, d_quantity, d_price) VALUES (?, ?, ?, ?, ?)',
          [providerId, itemRows[0].i_item_ID, row.date, row.qty, row.price]
        );
      }
    }

    for (let i = 0; i < 45; i += 1) {
      const providerId = pick(providerIds);
      const item = pick(allItems);
      const year = random() < 0.5 ? 2024 : 2025;
      const month = randomInt(1, 12);
      const day = randomInt(1, 28);
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const quantity = randomInt(1, 50);
      const price = roundMoney(item.priceMin + random() * (item.priceMax - item.priceMin));

      await connection.execute(
        'INSERT INTO deliveries (d_provider_ID, d_item_ID, d_date, d_quantity, d_price) VALUES (?, ?, ?, ?, ?)',
        [providerId, item.id, date, quantity, price]
      );
    }

    const priceHistoryCount = await countRows(connection, 'price_history');

    if (priceHistoryCount === 0) {
      const popularItems = allItems.slice(0, 10);

      for (const item of popularItems) {
        const entries = randomInt(2, 3);

        for (let i = 0; i < entries; i += 1) {
          const basePrice = item.priceMin + random() * (item.priceMax - item.priceMin) * 0.7;
          const oldPrice = roundMoney(basePrice);
          const newPrice = roundMoney(
            Math.min(
              item.priceMax,
              basePrice + (item.priceMax - basePrice) * (0.2 + random() * 0.5)
            )
          );
          const year = random() < 0.5 ? 2024 : 2025;
          const month = randomInt(1, 12);
          const day = randomInt(1, 28);
          const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

          await connection.execute(
            'INSERT INTO price_history (ph_item_ID, ph_date, ph_old_price, ph_new_price) VALUES (?, ?, ?, ?)',
            [item.id, date, oldPrice, newPrice]
          );
        }
      }
    }

    return {
      brands: await countRows(connection, 'car_brands'),
      models: await countRows(connection, 'car_models'),
      categories: await countRows(connection, 'categories'),
      items: await countRows(connection, 'items'),
      compatibility: await countRows(connection, 'item_compatibility'),
      providers: await countRows(connection, 'provider'),
      offers: await countRows(connection, 'part_offers'),
      deliveries: await countRows(connection, 'deliveries'),
      priceHistory: await countRows(connection, 'price_history')
    };
  });
}

async function main() {
  await initDb();

  const offerRows = await query('SELECT COUNT(*) AS count FROM part_offers');

  if (!RESET && Number(offerRows[0].count) > 0) {
    console.log('seed already applied');
    return;
  }

  const result = await runSeed();

  if (RESET) {
    console.log('data reset');
  }

  console.log('seed applied');
  console.log(`brands: ${result.brands}`);
  console.log(`models: ${result.models}`);
  console.log(`categories: ${result.categories}`);
  console.log(`items: ${result.items}`);
  console.log(`compatibility: ${result.compatibility}`);
  console.log(`providers: ${result.providers}`);
  console.log(`offers: ${result.offers}`);
  console.log(`deliveries: ${result.deliveries}`);
  console.log(`price_history: ${result.priceHistory}`);
}

main()
  .catch((error) => {
    console.error('seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
