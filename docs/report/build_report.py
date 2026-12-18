# -*- coding: utf-8 -*-
"""Сборка пояснительной записки «АвтоДеталь» (DOCX)."""

from pathlib import Path

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = Path(__file__).resolve().parent
IMAGES = REPORT_DIR / 'images'
OUT = ROOT / 'Пояснительная_записка_АвтоДеталь.docx'

doc = Document()

# ---------------------------------------------------------------------------
# Страница, поля и стили
# ---------------------------------------------------------------------------

section = doc.sections[0]
section.page_width = Cm(21.0)
section.page_height = Cm(29.7)
section.left_margin = Cm(3.0)
section.right_margin = Cm(1.5)
section.top_margin = Cm(2.0)
section.bottom_margin = Cm(2.0)
section.header_distance = Cm(1.0)
section.footer_distance = Cm(1.0)
section.different_first_page_header_footer = True

styles = doc.styles


def set_style_font(style, name='Times New Roman', size=None, bold=None, italic=None, color=None):
    style.font.name = name
    if size is not None:
        style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if italic is not None:
        style.font.italic = italic
    if color is not None:
        style.font.color.rgb = RGBColor(*color)
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.rFonts
    if rfonts is None:
        rfonts = OxmlElement('w:rFonts')
        rpr.insert(0, rfonts)
    for attr in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'):
        rfonts.set(qn(attr), name)


normal = styles['Normal']
set_style_font(normal, size=14)
normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
normal.paragraph_format.first_line_indent = Cm(1.25)
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_after = Pt(0)
normal.paragraph_format.space_before = Pt(0)

h1_style = styles['Heading 1']
set_style_font(h1_style, size=16, bold=True, color=(0, 0, 0))
h1_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
h1_style.paragraph_format.first_line_indent = Cm(0)
h1_style.paragraph_format.line_spacing = 1.5
h1_style.paragraph_format.space_before = Pt(12)
h1_style.paragraph_format.space_after = Pt(12)
h1_style.paragraph_format.keep_with_next = True

h2_style = styles['Heading 2']
set_style_font(h2_style, size=14, bold=True, color=(0, 0, 0))
h2_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
h2_style.paragraph_format.first_line_indent = Cm(1.25)
h2_style.paragraph_format.line_spacing = 1.5
h2_style.paragraph_format.space_before = Pt(12)
h2_style.paragraph_format.space_after = Pt(6)
h2_style.paragraph_format.keep_with_next = True

caption_style = styles['Caption']
set_style_font(caption_style, size=12, bold=False, italic=False, color=(0, 0, 0))
caption_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
caption_style.paragraph_format.first_line_indent = Cm(0)
caption_style.paragraph_format.line_spacing = 1.0
caption_style.paragraph_format.space_before = Pt(3)
caption_style.paragraph_format.space_after = Pt(12)

code_style = styles.add_style('CodeBlock', 1)  # WD_STYLE_TYPE.PARAGRAPH
code_style.base_style = normal
set_style_font(code_style, name='Consolas', size=8.5)
code_style.paragraph_format.first_line_indent = Cm(0)
code_style.paragraph_format.left_indent = Cm(0)
code_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
code_style.paragraph_format.line_spacing = 1.0
code_style.paragraph_format.space_before = Pt(0)
code_style.paragraph_format.space_after = Pt(0)

# нумерация страниц (кроме титульного листа)
footer_par = section.footer.paragraphs[0]
footer_par.alignment = WD_ALIGN_PARAGRAPH.CENTER
footer_par.paragraph_format.first_line_indent = Cm(0)
footer_par.paragraph_format.line_spacing = 1.0
run = footer_par.add_run()
run.font.name = 'Times New Roman'
run.font.size = Pt(10)
for kind, text in (('begin', None), ('instr', 'PAGE'), ('separate', None), ('text', '1'), ('end', None)):
    if kind == 'instr':
        el = OxmlElement('w:instrText')
        el.set(qn('xml:space'), 'preserve')
        el.text = text
    elif kind == 'text':
        el = OxmlElement('w:t')
        el.text = text
    else:
        el = OxmlElement('w:fldChar')
        el.set(qn('w:fldCharType'), kind)
    run._r.append(el)

# Word обновит поля (в том числе оглавление) при открытии
update_fields = OxmlElement('w:updateFields')
update_fields.set(qn('w:val'), 'true')
doc.settings.element.append(update_fields)


# ---------------------------------------------------------------------------
# Вспомогательные функции
# ---------------------------------------------------------------------------


def p(text='', bold_lead=None, italic=False, align=None):
    par = doc.add_paragraph()
    if bold_lead:
        lead = par.add_run(bold_lead)
        lead.bold = True
    if text:
        run = par.add_run(text)
        if italic:
            run.italic = True
    if align is not None:
        par.alignment = align
    return par


def bullet(text):
    return p('– ' + text)


def h1(text, new_page=False):
    par = doc.add_heading(text, level=1)
    if new_page:
        par.paragraph_format.page_break_before = True
    return par


def h2(text):
    return doc.add_heading(text, level=2)


def figure(filename, caption, width_cm=16.0):
    par = doc.add_paragraph()
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = par.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.space_before = Pt(6)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.0
    pf.keep_with_next = True
    pf.keep_together = True
    par.add_run().add_picture(str(IMAGES / filename), width=Cm(width_cm))
    doc.add_paragraph(caption, style='Caption')


def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill)
    tc_pr.append(shd)


def set_cell(cell, text, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, font_size=10.5, fill=None):
    cell.text = ''
    par = cell.paragraphs[0]
    par.alignment = align
    par.paragraph_format.first_line_indent = Cm(0)
    par.paragraph_format.line_spacing = 1.0
    par.paragraph_format.space_before = Pt(0)
    par.paragraph_format.space_after = Pt(0)
    run = par.add_run(text)
    run.font.name = 'Times New Roman'
    run.font.size = Pt(font_size)
    run.font.bold = bold
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    if fill:
        shade(cell, fill)


def add_table(caption, headers, rows, widths_cm, font_size=10.5):
    cap = doc.add_paragraph()
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.line_spacing = 1.0
    cap.paragraph_format.space_before = Pt(8)
    cap.paragraph_format.space_after = Pt(4)
    cap.paragraph_format.keep_with_next = True
    lead = cap.add_run(caption)
    lead.font.name = 'Times New Roman'
    lead.font.size = Pt(11)
    lead.font.bold = True

    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    for i, width in enumerate(widths_cm):
        table.columns[i].width = Cm(width)

    header_row = table.rows[0]
    tr_pr = header_row._tr.get_or_add_trPr()
    tbl_header = OxmlElement('w:tblHeader')
    tbl_header.set(qn('w:val'), 'true')
    tr_pr.append(tbl_header)

    for i, text in enumerate(headers):
        cell = header_row.cells[i]
        cell.width = Cm(widths_cm[i])
        set_cell(cell, text, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, font_size=font_size, fill='DCE6F1')

    for values in rows:
        row = table.add_row()
        tr_pr = row._tr.get_or_add_trPr()
        tr_pr.append(OxmlElement('w:cantSplit'))
        for i, value in enumerate(values):
            cell = row.cells[i]
            cell.width = Cm(widths_cm[i])
            set_cell(cell, str(value), font_size=font_size)

    # небольшой отступ после таблицы
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return table


def code_listing(rel_path):
    path = ROOT / rel_path
    filename_par = doc.add_paragraph()
    filename_par.paragraph_format.first_line_indent = Cm(0)
    filename_par.paragraph_format.space_before = Pt(10)
    filename_par.paragraph_format.space_after = Pt(2)
    filename_par.paragraph_format.line_spacing = 1.0
    filename_par.paragraph_format.keep_with_next = True
    run = filename_par.add_run(rel_path)
    run.font.name = 'Consolas'
    run.font.size = Pt(10)
    run.font.bold = True
    run.font.color.rgb = RGBColor(30, 58, 138)

    text = path.read_text(encoding='utf-8').replace('\t', '    ')
    for line in text.splitlines():
        doc.add_paragraph(line, style='CodeBlock')


# ---------------------------------------------------------------------------
# Титульный лист
# ---------------------------------------------------------------------------


def title_par(text='', size=14, bold=False, before=0, after=0, left_indent=None, align=WD_ALIGN_PARAGRAPH.CENTER):
    par = doc.add_paragraph()
    par.alignment = align
    pf = par.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    if left_indent is not None:
        pf.left_indent = Cm(left_indent)
    run = par.add_run(text)
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.font.bold = bold
    return par


title_par('Министерство науки и высшего образования Российской Федерации', 14)
title_par('Пензенский государственный университет', 14)
title_par('Кафедра «Вычислительная техника»', 14)

title_par('', 14, before=40)
title_par('ПОЯСНИТЕЛЬНАЯ ЗАПИСКА', 26, bold=True, before=90, after=6)
title_par('к курсовой работе', 16)
title_par('по дисциплине «Web-программирование»', 16, after=24)
title_par('Тема: «Разработка веб-приложения', 16, bold=True, before=24)
title_par('магазина автозапчастей с административной панелью»', 16, bold=True, after=48)

title_par('Выполнил студент группы', 14, left_indent=8.5, align=WD_ALIGN_PARAGRAPH.LEFT)
title_par('____________________________', 14, left_indent=8.5, align=WD_ALIGN_PARAGRAPH.LEFT, after=18)
title_par('Проверил:', 14, left_indent=8.5, align=WD_ALIGN_PARAGRAPH.LEFT)
title_par('к.т.н., доцент', 14, left_indent=8.5, align=WD_ALIGN_PARAGRAPH.LEFT)
title_par('____________________________', 14, left_indent=8.5, align=WD_ALIGN_PARAGRAPH.LEFT)

title_par('Пенза 2026', 14, before=170)

doc.add_page_break()

# ---------------------------------------------------------------------------
# Содержание
# ---------------------------------------------------------------------------


def add_toc():
    title_par('Содержание', 16, bold=True, after=12)
    par = doc.add_paragraph()
    par.paragraph_format.first_line_indent = Cm(0)
    par.paragraph_format.line_spacing = 1.0
    run = par.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    begin.set(qn('w:dirty'), 'true')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = 'TOC \\o "1-2" \\h \\z \\u'
    separate = OxmlElement('w:fldChar')
    separate.set(qn('w:fldCharType'), 'separate')
    placeholder = OxmlElement('w:t')
    placeholder.text = 'Оглавление будет построено при открытии документа.'
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    for el in (begin, instr, separate, placeholder, end):
        run._r.append(el)


add_toc()
doc.add_page_break()

# ---------------------------------------------------------------------------
# Введение
# ---------------------------------------------------------------------------

h1('Введение')
p('Магазин автозапчастей — это веб-приложение, в котором покупатель подбирает деталь по автомобилю, категории, названию или артикулу, сравнивает предложения поставщиков по цене, качеству, наличию и сроку поставки, складывает подходящие позиции в корзину и оформляет заказ. Владелец магазина должен видеть общую картину заказов, управлять ролями пользователей, статусами заказов, карточками товаров и предложениями поставщиков. Поэтому учебный проект «АвтоДеталь» объединяет витрину интернет-магазина и административную панель в одном веб-приложении.')
p('В качестве системы управления базами данных в окончательной версии используется MySQL 5.7+ (проверено на MySQL 8.0.34). Серверная часть написана на Node.js 16 и Express 4, обращается к базе через асинхронный драйвер mysql2; клиентская часть — одностраничное приложение на React 18 и Vite 4. Такое сочетание технологий поддерживает целостность данных, транзакции, разграничение прав доступа и удобный современный интерфейс.')
p('Цель работы — разработать веб-приложение магазина автозапчастей с административной панелью, клиентской витриной, корзиной, заказами и хранением данных в MySQL.')
p('Для достижения цели необходимо решить следующие задачи:')
bullet('изучить предметную область магазина автозапчастей и определить участников бизнес-процесса;')
bullet('сформулировать функциональные и нефункциональные требования к приложению;')
bullet('спроектировать архитектуру, модель данных, интерфейс REST API и UML-диаграммы;')
bullet('реализовать серверную часть на Node.js/Express и клиентскую часть на React;')
bullet('перенести хранение данных с SQLite на MySQL и предусмотреть миграции и заполнение тестовыми данными;')
bullet('реализовать административную панель: сводку, роли пользователей, статусы заказов, товары и предложения поставщиков;')
bullet('проверить сборку, основные сценарии, ограничения доступа и оформить пояснительную записку.')
p('Объектом исследования является процесс подбора и оформления заказа автозапчастей. Предметом исследования являются методы и средства разработки веб-приложения для автоматизации работы магазина автозапчастей с административной панелью.')
p('Практическая значимость работы состоит в том, что приложение можно использовать как учебный прототип и как основу для дальнейшей доработки: оно демонстрирует полный путь данных от действия пользователя в браузере до записи в MySQL, транзакционную работу с заказом, JWT-аутентификацию и серверную проверку роли администратора.')
p('Пояснительная записка состоит из введения, пяти разделов, заключения, списка литературы и двух приложений. В первом разделе анализируется предметная область и формулируются требования; во втором описывается проектирование; в третьем — реализация; в четвёртом — интерфейс и порядок работы; в пятом — тестирование. В приложении А приведены листинги основных модулей, в приложении Б — UML-схемы.')

# ---------------------------------------------------------------------------
# 1 Анализ предметной области
# ---------------------------------------------------------------------------

h1('1 Анализ предметной области', new_page=True)
h2('1.1 Назначение приложения')
p('Приложение «АвтоДеталь» предназначено для магазина, продающего запасные части для легковых автомобилей. Покупатель выбирает нужную деталь по названию, артикулу, категории или совместимости с конкретной маркой и моделью автомобиля. Для одной и той же детали могут существовать предложения разных поставщиков с разными ценой, наличием, сроком доставки и градацией качества. Приложение помогает сравнить эти предложения в одном месте и оформить заказ без переписки и ручного учёта.')
p('Пользователи приложения делятся на три группы. Гость может зарегистрироваться и войти в систему. Авторизованный пользователь видит каталог, карточки деталей, предложения поставщиков, корзину, свои заказы, справочники поставщиков и историю поставок. Администратор дополнительно получает доступ к панели управления: видит сводную статистику, управляет ролями пользователей, статусами всех заказов, карточками товаров и предложениями поставщиков. Роль администратора не является отдельным приложением: это расширение прав того же пользователя.')
p('В окончательной версии приложения каталог содержит 302 детали, 20 марок автомобилей, 103 модели, 12 категорий, 15 поставщиков и 1379 предложений. Данные создаются скриптом seed и могут быть сброшены командой npm run seed -- --reset без удаления пользователей.')

h2('1.2 Предметная область и сущности')
p('Основными сущностями предметной области являются:')
bullet('пользователь (users) — учётная запись с email, именем, хешем пароля и ролью user или admin;')
bullet('марка автомобиля (car_brands) и модель (car_models) — справочник автомобилей с годом начала и окончания выпуска;')
bullet('деталь (items) — товар с названием, артикулом и категорией;')
bullet('совместимость (item_compatibility) — связь «деталь — модель автомобиля»;')
bullet('поставщик (provider) — организация, предлагающая детали;')
bullet('предложение поставщика (part_offers) — цена, градация и балл качества, остаток на складе и срок поставки;')
bullet('корзина (cart_items) — выбранные пользователем предложения с количеством;')
bullet('заказ (orders) и позиции заказа (order_items) — зафиксированные покупки с ценой на момент оформления;')
bullet('поставка (deliveries) и история цен (price_history) — справочные исторические данные.')

p('Качество запчасти задаётся одной из пяти градаций: OEM (высший балл 5), Original (4), Premium (3), Analog (2), Economy (1). Балл хранится в отдельном поле quality_score и используется при сортировке предложений. Для детали может быть несколько предложений (в тестовых данных — 3–6 на деталь). Предложения с нулевым остатком показываются в карточке детали последними, а кнопка добавления в корзину для них недоступна. Если у детали нет ни одного предложения с положительным остатком, в каталоге выводится серый бейдж «Нет в наличии».')
p('Бизнес-правила отражены в схеме базы и в серверных проверках:')
bullet('артикул детали уникален; пара «пользователь — предложение» в корзине уникальна; количество в корзине всегда больше нуля;')
bullet('цена в позиции заказа копируется в поле price_at_order и не меняется при последующем изменении предложения;')
bullet('заказ создаётся только при непустой корзине и только в транзакции: создаётся заказ, его позиции, после чего корзина очищается;')
bullet('статус заказа принимает одно из значений pending, paid, shipped, completed, cancelled; отменённые заказы не учитываются в выручке;')
bullet('удаление детали или предложения каскадно удаляет связанные элементы корзины, но запрещено, если предложение уже используется в позициях заказов (ограничение ON DELETE RESTRICT).')

h2('1.3 Требования к приложению')
p('Функциональные требования к приложению:')
bullet('регистрация и вход по email и паролю, выдача JWT, просмотр текущего пользователя;')
bullet('просмотр каталога с поиском, фильтрацией по категории, марке и модели, сортировкой и пагинацией;')
bullet('просмотр карточки детали: совместимые модели, список предложений с ценой, качеством, наличием и сроком;')
bullet('добавление предложения в корзину, изменение количества, удаление позиции и очистка корзины;')
bullet('оформление заказа, просмотр истории заказов и их статусов;')
bullet('просмотр справочников поставщиков, поставок и истории цен;')
bullet('административная панель со сводкой, управлением пользователями, заказами, товарами и предложениями;')
bullet('серверное разграничение доступа: административные маршруты доступны только роли admin.')

p('Нефункциональные требования:')
bullet('работа под Node.js 16.20.2 и macOS 10.13 High Sierra; для MySQL на этой системе рекомендуется ветка 5.7, при этом код совместим с MySQL 8.0;')
bullet('поддержка кириллицы: кодировка utf8mb4, collation utf8mb4_unicode_ci; поиск по русским названиям регистронезависимый;')
bullet('безопасность: пароли хранятся только в виде bcrypt-хешей, JWT имеет срок действия, SQL-запросы параметризованы, роль проверяется на сервере;')
bullet('удобство: адаптивный интерфейс, понятные сообщения об ошибках, подтверждение удаления, состояния загрузки;')
bullet('сопровождаемость: миграции SQL, идемпотентный seed, конфигурация через .env, документация README;')
bullet('отсутствие нативной компиляции: драйвер mysql2 и bcryptjs являются чистыми JavaScript-пакетами.')

h2('1.4 Выбор средств реализации')
p('Серверная часть реализована на Node.js 16 с использованием Express 4. Node.js выбран как единая среда для REST API и сборки клиента; Express — как лёгкий фреймворк с понятной маршрутизацией и middleware. Для работы с MySQL используется mysql2/promise: он поддерживает асинхронные запросы, пул соединений, подготовленные выражения и транзакции, а также не требует компиляции нативных аддонов. Это важно для запуска на macOS High Sierra и для воспроизводимости установки по package-lock.json.')
p('В качестве СУБД выбрана MySQL: она обеспечивает транзакции InnoDB, внешние ключи, ограничения CHECK, индексы, кодировку utf8mb4 и привычный SQL. По сравнению с SQLite MySQL лучше подходит для многопользовательского веб-приложения и позволяет явно управлять соединениями и блокировками. В текущей версии все SQL-файлы миграций и скрипт seed переписаны под MySQL; прежняя SQLite-база в проекте больше не используется.')
p('Клиентская часть построена на React 18 и Vite 4. React обеспечивает компонентный подход и перерисовку интерфейса при изменении состояния, React Router 6 — клиентскую маршрутизацию, Axios — работу с REST API и перехват JWT. Стили написаны на обычном CSS с использованием переменных: это позволяет обойтись без тяжёлых библиотек и сохранить единый минималистичный стиль в тёмно-синей и синей гамме. Сборка Vite ориентирована на Safari 13.1.')

# ---------------------------------------------------------------------------
# 2 Проектирование системы
# ---------------------------------------------------------------------------

h1('2 Проектирование системы', new_page=True)
h2('2.1 Архитектура приложения')
p('Приложение построено по трёхзвенной архитектуре. Первый уровень — одностраничное приложение React, которое выполняется в браузере пользователя. Второй уровень — сервер приложений Node.js/Express, предоставляющий REST API. Третий уровень — сервер базы данных MySQL. Клиент не обращается к базе напрямую: любые данные проходят через HTTP-API, что позволяет централизованно проверять права, валидировать входные данные и возвращать единообразные ответы.')
p('В режиме разработки Vite поднимает dev-сервер на порту 5173 и проксирует запросы /api на Express на порту 5000. В производственной сборке статические файлы клиента размещаются отдельно, а адрес API задаётся переменной окружения. Сервер приложений хранит пул соединений mysql2 и обрабатывает запросы асинхронно; каждый административный маршрут защищён JWT-аутентификацией и проверкой роли. На рисунке 1 показана диаграмма развёртывания.')
figure('uml-01-deployment.png', 'Рисунок 1 — Диаграмма развёртывания приложения')

h2('2.2 Диаграмма вариантов использования')
p('На диаграмме вариантов использования (рисунок 2) определены три актёра: гость, пользователь и администратор. Гость может зарегистрироваться и войти. Пользователь может просматривать каталог, искать и фильтровать детали, открывать карточку с предложениями, работать с корзиной, оформлять заказ, смотреть историю заказов, справочники поставщиков и историю поставок. Администратор дополнительно получает сценарии управления пользователями, заказами, товарами и предложениями, а также просмотр сводной статистики. Администратор — это пользователь с ролью admin, поэтому он может пользоваться и пользовательскими сценариями.')
figure('uml-02-usecase.png', 'Рисунок 2 — Диаграмма вариантов использования')

h2('2.3 Модель данных и диаграмма классов')
p('Логическая модель данных включает 13 предметных таблиц и служебную таблицу schema_migrations. Центральными сущностями являются деталь (Item), предложение поставщика (Offer) и заказ (Order). Деталь связана с категорией многие-к-одному и с моделями автомобилей отношением многие-ко-многим через таблицу item_compatibility. Предложение связывает деталь и поставщика и хранит цену, наличие, срок и качество. Заказ принадлежит пользователю и содержит позиции order_items, каждая из которых ссылается на предложение и хранит цену на момент покупки. Корзина представлена таблицей cart_items с уникальной парой user_id и offer_id.')
p('На диаграмме классов (рисунок 3) показаны основные классы, их атрибуты и связи. Для наглядности методы классов не выводились: в приложении логика работы с данными сосредоточена в маршрутах и SQL-запросах, а не в объектах-сущностях. Связь Item — CarModel «многие-ко-многим» реализована таблицей item_compatibility. Сущности Delivery и PriceHistory отражают исторические данные: поставки привязаны к детали и поставщику, история цен — к детали.')
figure('uml-03-classes.png', 'Рисунок 3 — Диаграмма классов предметной области')
p('Характеристика основных таблиц приведена в таблице 1.')
add_table(
    'Таблица 1 — Основные таблицы базы данных',
    ['Таблица', 'Назначение', 'Основные связи'],
    [
        ['users', 'Учётные записи: email, username, password_hash, role', '1:N с orders и cart_items'],
        ['provider', 'Поставщики: название, адрес, телефон', '1:N с part_offers и deliveries'],
        ['items', 'Детали: название, уникальный артикул, category_id', 'N:1 с categories; N:M с car_models; 1:N с offers, deliveries, price_history'],
        ['deliveries', 'История поставок: дата, количество, цена', 'N:1 с items и provider'],
        ['price_history', 'История цен: старая и новая цена, дата', 'N:1 с items'],
        ['car_brands', 'Марки автомобилей', '1:N с car_models'],
        ['car_models', 'Модели автомобилей и годы выпуска', 'N:1 с car_brands; N:M с items'],
        ['categories', 'Категории деталей', '1:N с items (ON DELETE SET NULL)'],
        ['item_compatibility', 'Совместимость детали с моделями', 'N:1 с items и car_models'],
        ['part_offers', 'Предложения поставщиков: цена, качество, наличие, срок', 'N:1 с items и provider; 1:N с cart_items и order_items'],
        ['cart_items', 'Корзина пользователя; пара (user_id, offer_id) уникальна', 'N:1 с users и part_offers'],
        ['orders', 'Заказы: дата, статус, сумма', 'N:1 с users; 1:N с order_items'],
        ['order_items', 'Позиции заказа; цена фиксируется в price_at_order', 'N:1 с orders; N:1 с part_offers (RESTRICT)'],
    ],
    [3.1, 7.1, 6.3],
    font_size=10.0,
)
p('Все таблицы используют движок InnoDB, кодировку utf8mb4 и collation utf8mb4_unicode_ci. Схема создаётся миграциями 001_init.sql, 002_shop.sql и 003_shop_v2.sql. Служебная таблица schema_migrations хранит имена уже применённых файлов, что защищает от повторного выполнения миграций. Ограничения CHECK (например, допустимые градации качества и положительное количество в корзине) действуют в MySQL 8.0 и игнорируются в MySQL 5.7, поэтому сервер дополнительно валидирует данные.')

h2('2.4 Диаграмма последовательности')
p('На рисунке 4 приведена диаграмма последовательности для административного сценария «изменение статуса заказа». Администратор выбирает новый статус в карточке заказа. Клиент отправляет PATCH-запрос на /api/admin/orders/:id/status с JWT в заголовке Authorization. Express последовательно применяет middleware requireAuth (проверка подписи и срока JWT, чтение пользователя из базы) и requireAdmin (проверка role = admin). Затем сервер проверяет допустимость статуса, обновляет запись orders и возвращает заказ вместе с позициями. Клиент показывает уведомление и обновляет карточку. Если JWT отсутствует или недействителен, возвращается 401; если роль не admin — 403.')
figure('uml-04-sequence.png', 'Рисунок 4 — Диаграмма последовательности изменения статуса заказа администратором')

h2('2.5 Диаграмма деятельности')
p('Диаграмма деятельности на рисунке 5 описывает основной сценарий оформления заказа. После нажатия кнопки «Оформить заказ» клиент отправляет POST /api/shop/orders. Если JWT недействителен, возвращается 401. При пустой корзине возвращается 400. В остальных случаях сервер начинает транзакцию: создаёт запись в orders, переносит позиции корзины в order_items с копией текущей цены и удаляет корзину пользователя. Только после успешного выполнения всех шагов транзакция фиксируется (COMMIT), клиент получает заказ и переходит на страницу истории заказов. При ошибке выполняется ROLLBACK, поэтому заказ и корзина остаются согласованными.')
figure('uml-05-activity.png', 'Рисунок 5 — Диаграмма деятельности оформления заказа')

h2('2.6 Проектирование REST API')
p('API разделён на три группы: /api/auth (аутентификация), /api/shop (витрина и заказы пользователя) и /api/admin (администрирование). Все ответы имеют единый вид: успешный результат помещается в поле data, ошибка — в поле error или message; для ошибок валидации может возвращаться объект errors с сообщениями по полям. Для каталога дополнительно возвращается total — общее число найденных деталей. Основные маршруты приведены в таблице 2.')
add_table(
    'Таблица 2 — Основные маршруты REST API',
    ['Метод', 'Маршрут', 'Назначение', 'Доступ'],
    [
        ['POST', '/api/auth/register', 'Регистрация пользователя', 'все'],
        ['POST', '/api/auth/login', 'Вход по email и паролю', 'все'],
        ['GET', '/api/auth/me', 'Текущий пользователь', 'user'],
        ['GET', '/api/shop/brands', 'Марки автомобилей', 'user'],
        ['GET', '/api/shop/models?brandId=', 'Модели выбранной марки', 'user'],
        ['GET', '/api/shop/categories', 'Категории деталей', 'user'],
        ['GET', '/api/shop/items', 'Каталог: поиск, фильтры, сортировка, limit и offset', 'user'],
        ['GET', '/api/shop/items/:id', 'Деталь, совместимые модели и предложения', 'user'],
        ['GET, POST', '/api/shop/cart', 'Корзина: чтение и добавление предложения', 'user'],
        ['PATCH, DELETE', '/api/shop/cart/:id', 'Количество позиции или её удаление', 'user'],
        ['DELETE', '/api/shop/cart', 'Очистка корзины', 'user'],
        ['POST, GET', '/api/shop/orders', 'Оформить заказ или получить свои заказы', 'user'],
        ['GET', '/api/shop/providers, /deliveries', 'Поставщики и история поставок', 'user'],
        ['GET', '/api/shop/price-history/:itemId', 'История цен детали', 'user'],
        ['GET', '/api/admin/stats', 'Сводка для администратора', 'admin'],
        ['GET', '/api/admin/users', 'Пользователи с числом заказов и суммой', 'admin'],
        ['PATCH', '/api/admin/users/:id/role', 'Изменение роли пользователя', 'admin'],
        ['GET', '/api/admin/orders', 'Все заказы с покупателями и позициями', 'admin'],
        ['PATCH', '/api/admin/orders/:id/status', 'Изменение статуса заказа', 'admin'],
        ['GET, POST', '/api/admin/items', 'Список деталей и создание детали', 'admin'],
        ['PATCH, DELETE', '/api/admin/items/:id', 'Изменение или удаление детали', 'admin'],
        ['GET, POST', '/api/admin/offers', 'Список и создание предложений', 'admin'],
        ['PATCH, DELETE', '/api/admin/offers/:id', 'Изменение или удаление предложения', 'admin'],
    ],
    [1.8, 6.0, 6.7, 2.0],
    font_size=9.5,
)
p('Параметры фильтрации каталога: brandId, modelId, categoryId, search, sort, limit, offset. Значение sort выбирается из белого списка (name_asc, price_asc, price_desc, quality_desc); limit и offset проверяются как целые положительные числа и подставляются в LIMIT/OFFSET только после проверки. Поиск по названию и артикулу использует коллимацию utf8mb4_unicode_ci, поэтому не требует специальных функций вроде lower() и корректно работает с кириллицей. Административные маршруты дополнительно поддерживают поиск по пользователям, товарам и предложениям.')

h2('2.7 Разграничение доступа и безопасность')
p('Пароли не хранятся в открытом виде: при регистрации bcryptjs формирует хеш со стоимостью 10, а при входе пароль сравнивается с хешем. JWT подписывается секретом из .env, содержит идентификатор пользователя (sub) и роль, имеет срок действия (по умолчанию 7d) и issuer. Middleware requireAuth проверяет подпись, срок и наличие пользователя в базе при каждом запросе; middleware requireAdmin пропускает только role = admin. Благодаря чтению роли из базы изменение роли начинает действовать без ожидания истечения старого токена.')
p('Дополнительные меры:')
bullet('все значения в SQL передаются через плейсхолдеры ?; динамически подставляются только проверенные LIMIT/OFFSET;')
bullet('сервер валидирует email, username, пароль, длину полей, числовые диапазоны цены, наличия и срока, допустимые статусы и градации качества;')
bullet('нельзя снять роль администратора с самого себя; нельзя снять роль с последнего администратора; проверка выполняется в транзакции с блокировкой FOR UPDATE;')
bullet('удаление товара или предложения, используемого в заказах, блокируется внешним ключом RESTRICT; API возвращает 409 с понятным сообщением;')
bullet('CORS разрешает только источники, перечисленные в CLIENT_ORIGIN; в production без JWT_SECRET сервер не запускается;')
bullet('скрытие ссылки «Админ-панель» и перенаправление с /admin для обычного пользователя не заменяют серверную проверку requireAdmin.')

# ---------------------------------------------------------------------------
# 3 Реализация приложения
# ---------------------------------------------------------------------------

h1('3 Реализация приложения', new_page=True)
h2('3.1 Структура проекта')
p('Проект разделён на две самостоятельные части: server (REST API и работа с MySQL) и client (React-приложение). Основные файлы и каталоги приведены ниже.')
for line in [
    'Курсач Web/',
    '├── server/',
    '│   ├── src/',
    '│   │   ├── index.js            # Express, CORS, запуск и остановка',
    '│   │   ├── config.js           # чтение .env и параметры MySQL/JWT',
    '│   │   ├── db.js               # пул mysql2, миграции, транзакции',
    '│   │   ├── routes/auth.js      # регистрация, вход, /me',
    '│   │   ├── routes/shop.js      # каталог, корзина, заказы, справочники',
    '│   │   ├── routes/admin.js     # административные маршруты',
    '│   │   ├── middleware/auth.js  # проверка JWT',
    '│   │   ├── middleware/admin.js # проверка роли admin',
    '│   │   ├── middleware/asyncHandler.js',
    '│   │   ├── migrations/         # 001_init.sql, 002_shop.sql, 003_shop_v2.sql',
    '│   │   └── scripts/            # seed.js, makeAdmin.js',
    '│   └── package.json',
    '├── client/',
    '│   ├── src/',
    '│   │   ├── App.jsx             # маршруты, включая /admin',
    '│   │   ├── pages/              # Dashboard, ItemPage, Cart, Orders, Admin и др.',
    '│   │   ├── components/         # Navbar, AdminRoute, ProtectedRoute и др.',
    '│   │   ├── api/                # axios.js, shop.js, admin.js',
    '│   │   ├── context/            # AuthContext, CartContext, ToastContext',
    '│   │   └── styles/             # tokens.css, shop.css, admin.css и др.',
    '│   └── package.json',
    '├── docs/report/                # исходники отчёта и изображения',
    '├── README.md',
    '└── setup.sh',
]:
    doc.add_paragraph(line, style='CodeBlock')

h2('3.2 Серверная часть')
p('Точка входа сервера — server/src/index.js. Она создаёт Express-приложение, включает CORS с проверкой списка CLIENT_ORIGIN, подключает JSON-парсер с ограничением размера, регистрирует группы маршрутов /api/auth, /api/shop и /api/admin, а затем асинхронно запускает initDb() и app.listen(). При завершении процесса сервер закрывает HTTP-сервер и пул MySQL. Ошибки асинхронных обработчиков перехватываются обёрткой asyncHandler, потому что Express 4 не умеет сам передавать rejected promise в обработчик ошибок.')
p('Конфигурация читается из server/.env: PORT, CLIENT_ORIGIN, JWT_SECRET, JWT_EXPIRES_IN, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME. Для базы заданы значения по умолчанию (root без пароля, autopassport), пригодные только для локального учебного запуска. Имя базы проверяется регулярным выражением перед подстановкой в служебные SQL-команды.')
p('Модули middleware разделены по ответственности: auth.js проверяет JWT и загружает пользователя; admin.js проверяет роль; asyncHandler.js передаёт ошибки в next. Маршруты auth и shop работают с обычными пользователями, маршруты admin подключают оба middleware. Такой подход делает проверку прав явной и единообразной.')

h2('3.3 Работа с MySQL: пул, миграции, транзакции')
p('Модуль db.js инкапсулирует всю работу с MySQL. При первом вызове initDb() создаётся служебное подключение без выбранной базы и выполняется CREATE DATABASE IF NOT EXISTS с кодировкой utf8mb4 и collation utf8mb4_unicode_ci (если у пользователя есть право CREATE). Затем через отдельное подключение с multipleStatements применяются SQL-файлы из migrations, отсутствующие в schema_migrations; каждая миграция выполняется с записью в журнал. После миграций создаётся пул mysql2/promise с параметрами charset utf8mb4, dateStrings, decimalNumbers, connectionLimit 10. Функции query и execute возвращают строки или метаданные результата, withTransaction предоставляет соединение с автоматическим BEGIN/COMMIT/ROLLBACK, closePool корректно завершает пул.')
p('Для операций с заказом и seed используется withTransaction. В заказе это гарантирует, что orders, order_items и очистка cart_items выполнятся как одна операция. Для смены роли администратора используется транзакция с SELECT ... FOR UPDATE, чтобы правило «последний администратор не может быть понижен» не нарушалось при одновременных запросах. Все SQL-запросы в маршрутах используют плейсхолдеры mysql2 и не собирают значения через конкатенацию.')
p('Миграции: 001_init.sql создаёт users; 002_shop.sql — provider, items, deliveries и price_history; 003_shop_v2.sql — car_brands, car_models, categories, item_compatibility, part_offers, cart_items, orders и order_items, а также добавляет category_id в items. Внешние ключи и индексы имеют явные имена. Для MySQL 5.7 поле email имеет длину 191 символ, чтобы уникальный индекс utf8mb4 гарантированно помещался в старом формате строки.')
p('Скрипт seed.js открывает транзакцию и идемпотентно заполняет справочники и данные: 20 марок, 103 модели, 12 категорий, 302 детали, 1475 связей совместимости, 15 поставщиков, 1379 предложений, 50 поставок и 28 записей истории цен. При наличии предложений повторный запуск выводит seed already applied. Команда npm run seed -- --reset очищает все таблицы, кроме users и schema_migrations, после чего заполняет данные заново; пользователи и их JWT при этом сохраняются.')

h2('3.4 Аутентификация и авторизация')
p('Маршруты /api/auth/register, /api/auth/login и /api/auth/me реализованы в routes/auth.js. При регистрации проверяются email, username (3–24 символа, допустимы буквы, цифры, точка, дефис, подчёркивание) и пароль (не менее 8 символов и не более 72 байт в UTF-8 из-за ограничения bcrypt). Email и username уникальны; дубли обрабатываются по коду ошибки MySQL ER_DUP_ENTRY. Пароль хешируется bcryptjs, роль нового пользователя всегда user.')
p('При успешном входе возвращаются токен и публичные данные пользователя (id, email, username, role, created_at); password_hash никогда не возвращается. Middleware requireAuth извлекает Bearer-токен, проверяет подпись, срок и issuer, затем читает пользователя из базы и сохраняет его в req.user. Middleware requireAdmin проверяет req.user.role === "admin" и возвращает 403 в противном случае. Маршрут /api/auth/me возвращает актуального пользователя.')
p('Выдача роли администратора выполняется из командной строки: npm run make-admin -- user@example.com. Скрипт makeAdmin.js подключается к MySQL, находит пользователя по email и обновляет role на admin; клиентский интерфейс после повторного входа получает новую роль. В тестовой проверке роль была выдана учётной записи admin@autodetali.ru, а обычный пользователь ivan_petrov использовался для проверки ограничений доступа.')

h2('3.5 Каталог, корзина и заказы')
p('Маршруты каталога в routes/shop.js возвращают справочники марок, моделей и категорий, а также список деталей с агрегированными данными: количество предложений, суммарный остаток, минимальную и максимальную цену, лучший балл качества. Для карточки детали дополнительно возвращаются совместимые модели и список предложений с информацией о поставщике; сортировка предложений — сначала доступные, затем по убыванию качества и возрастанию цены. Фильтр по марке и модели учитывает таблицу item_compatibility.')
p('Корзина хранится в cart_items. При повторном добавлении того же предложения количество увеличивается, при quantity = 0 позиция удаляется. Итог корзины рассчитывается на сервере и возвращается вместе с позициями. Оформление заказа выполняется в withTransaction: проверяется непустая корзина, создаётся orders с суммой, позиции переносятся в order_items с ценой price_at_order, корзина очищается. При ошибке на любом шаге выполняется ROLLBACK. История заказов пользователя возвращается с позициями и статусами.')
p('Справочники /providers, /deliveries и /price-history/:itemId доступны авторизованному пользователю и используются на соответствующих страницах клиента. Все числовые поля (цены, количества, баллы качества) нормализуются к number перед отправкой JSON; даты возвращаются строками MySQL и форматируются на клиенте с учётом Safari.')

h2('3.6 Административная панель: серверная часть')
p('Административные маршруты вынесены в routes/admin.js. В начале модуля подключены requireAuth и requireAdmin, поэтому ни один административный запрос не выполняется без действующего JWT и роли admin. Дополнительная проверка роли выполняется в каждом запросе и не зависит от того, скрыта ли ссылка в интерфейсе.')
p('Сводка GET /api/admin/stats возвращает пользователей, детали, предложения, заказы, сумму выручки без отменённых заказов, число заказов в обработке и число деталей, у которых нет ни одного предложения с положительным остатком. Списки пользователей и заказов содержат связанные агрегаты: количество заказов и сумму покупок пользователя, покупателя, email и позиции заказа.')
p('Управление ролями PATCH /api/admin/users/:id/role принимает только user или admin. В транзакции строка пользователя блокируется FOR UPDATE; запрещено понижать самого себя и снимать роль с последнего администратора. Управление заказами PATCH /api/admin/orders/:id/status проверяет допустимый статус и возвращает обновлённый заказ с позициями.')
p('Товары: GET /api/admin/items возвращает категории, количество офферов, суммарное наличие и диапазон цен; POST и PATCH валидируют название (до 255 символов), артикул (до 100 символов) и категорию; дубликат артикула даёт 409. DELETE удаляет деталь каскадно по связанным офферам и совместимости, но при наличии позиций заказов возвращает 409. Предложения: GET /api/admin/offers поддерживает поиск по детали, артикулу, поставщику и качеству и отдаёт до 100 записей (максимум 500); POST и PATCH валидируют цену, наличие, срок и градацию, автоматически вычисляют quality_score (OEM — 5, Original — 4, Premium — 3, Analog — 2, Economy — 1); DELETE возвращает 409, если предложение используется в заказе. Полный листинг модуля приведён в приложении А.')

h2('3.7 Клиентская часть')
p('Клиент состоит из страниц входа и регистрации, каталога, карточки детали, корзины, заказов, поставщиков, истории поставок и административной панели. Общие состояния вынесены в контексты: AuthContext хранит пользователя и токен, CartContext — счётчик корзины, ToastContext — всплывающие уведомления. Защищённые маршруты обёрнуты в ProtectedRoute, а маршрут /admin — дополнительно в AdminRoute. Компонент AdminRoute проверяет user.role === "admin" и при отсутствии прав возвращает Navigate на главную; Navbar показывает ссылку «Админ-панель» только администратору.')
p('Страница Admin.jsx реализует пять вкладок: «Обзор», «Пользователи», «Заказы», «Товары», «Предложения». Данные загружаются через api/admin.js: getAdminStats, getAdminUsers, updateUserRole, getAdminOrders, updateOrderStatus, getAdminItems, createAdminItem, updateAdminItem, deleteAdminItem, getAdminOffers, createAdminOffer, updateAdminOffer, deleteAdminOffer. Состояние вкладки, поиск с задержкой 300 мс, формы создания и редактирования, ошибки полей и индикаторы загрузки реализованы хуками useState/useEffect/useCallback. После мутаций обновляются список и сводка; пользователь видит toast об успехе или ошибке.')
p('Стили административной панели вынесены в styles/admin.css и используют те же CSS-переменные, что и витрина: тёмно-синие заголовки, светло-синие акценты, карточки со скруглениями и адаптивные таблицы. Для экранов до 980 и 640 пикселей перестраиваются сетка формы, панель вкладок и таблицы. В интерфейсе нет внешних CDN и тяжёлых UI-библиотек.')

h2('3.8 Валидация и обработка ошибок')
p('Сервер проверяет все входные данные до выполнения SQL. Для ошибок валидации возвращается 400 и объект errors по полям; для конфликтов уникальности и внешних ключей — 409; для отсутствующих записей — 404; для отсутствия или истечения JWT — 401; для недостаточной роли — 403. Это позволяет клиенту показывать понятные сообщения, не полагаясь только на общий текст «Ошибка».')
p('На клиенте функция getApiMessage извлекает message или error из ответа, а getFieldErrors возвращает errors для подсветки конкретных полей форм. В Admin.jsx ошибки полей выводятся под соответствующими input/select. Для опасных операций (удаление детали, предложения) используется подтверждение window.confirm; кнопки блокируются на время запроса; компонент Spinner показывает состояние загрузки. Если пользователь не администратор, клиентский маршрут /admin перенаправляет его в каталог, а прямой запрос к API всё равно получает 403.')

# ---------------------------------------------------------------------------
# 4 Описание интерфейса и порядок работы
# ---------------------------------------------------------------------------

h1('4 Описание интерфейса и порядок работы', new_page=True)
p('В этом разделе приведены снимки экрана приложения, полученные при работе с тестовой MySQL-базой. Ниже описаны основные страницы и действия пользователя и администратора.')

h2('4.1 Вход и регистрация')
p('Страница входа содержит поля email и пароль, кнопку «Войти» и ссылку на регистрацию. При ошибке сервер возвращает сообщение, которое показывается под формой; при успехе токен сохраняется, а пользователь попадает в каталог. На странице регистрации проверяются длина имени пользователя, формат email и длина пароля; занятые email и имя отклоняются с сообщением.')
figure('ui-01-login.png', 'Рисунок 6 — Страница входа в приложение')

h2('4.2 Каталог деталей')
p('Каталог — главная страница приложения. В левой колонке расположены поиск, категории, выбор марки и модели; в основной области — карточки деталей с артикулом, совместимыми автомобилями, диапазоном цен, бейджем качества и количеством предложений. Над списком показывается «Показано 24 из 302»; кнопка «Показать ещё 24» догружает следующую порцию. На рисунке 7 виден каталог после входа пользователя ivan_petrov; в тестовых данных 302 детали по 12 категориям.')
figure('ui-02-catalog.png', 'Рисунок 7 — Каталог запчастей с фильтрами и карточками деталей')

h2('4.3 Карточка детали и предложения')
p('Карточка детали открывается по кнопке «Подробнее». Вверху показаны артикул, название и категория, ниже — совместимые модели автомобилей. В разделе предложений выводятся поставщик, градация качества, цена, остаток и срок поставки; предложения сортируются по доступности, качеству и цене. У недоступного предложения кнопка «В корзину» заменена на «Нет в наличии», рядом может быть отметка «Лучшая цена» или «Лучшее качество». На рисунке 8 показана деталь «Ремень ГРМ Continental» с тремя предложениями.')
figure('ui-03-item.png', 'Рисунок 8 — Карточка детали и предложения поставщиков')

h2('4.4 Корзина и оформление заказа')
p('В корзине перечислены выбранные предложения с поставщиком, качеством, ценой, количеством и суммой. Количество меняется кнопками «−» и «+»; удаление позиции и очистка корзины выполняются через API с подтверждением. Справа показывается итог, число позиций и кнопка «Оформить заказ». После успешного оформления корзина очищается, пользователь переходит к истории заказов. На рисунке 9 показана корзина с двумя единицами товара, на рисунке 10 — история заказов пользователя со статусами «В обработке», «Оплачен», «Отправлен».')
figure('ui-04-cart.png', 'Рисунок 9 — Корзина пользователя')
figure('ui-05-orders.png', 'Рисунок 10 — История заказов пользователя')

h2('4.5 Административная панель: обзор')
p('Администратор входит под своей учётной записью и в навбаре видит ссылку «Админ-панель». На вкладке «Обзор» расположены семь показателей: пользователи, детали, предложения, заказы, выручка, ожидающие обработки заказы и детали без наличия. Ниже выводятся последние пять заказов с покупателем, датой, статусом и суммой. На рисунке 11 показана сводка после тестового наполнения: 2 пользователя, 302 детали, 1379 предложений, 3 заказа, выручка 3675 ₽, 1 заказ в обработке, 12 деталей без наличия.')
figure('ui-06-admin-overview.png', 'Рисунок 11 — Административная панель: вкладка «Обзор»')

h2('4.6 Управление пользователями')
p('Вкладка «Пользователи» показывает таблицу с ID, именем, email, ролью, числом заказов, суммой и датой регистрации. Поиск фильтрует по имени и email. Роль меняется через выпадающий список; для собственной строки и для последнего администратора список заблокирован и на клиенте, и на сервере. На рисунке 12 показаны пользователи admin (администратор, это вы) и ivan_petrov (пользователь, 3 заказа).')
figure('ui-07-admin-users.png', 'Рисунок 12 — Управление пользователями')

h2('4.7 Управление заказами')
p('Вкладка «Заказы» выводит все заказы магазина в виде раскрывающихся карточек. В заголовке — номер, покупатель, дата, статус и сумма; внутри — выбор нового статуса, email покупателя и таблица позиций с количеством, ценой и суммой. Изменение статуса отправляет PATCH-запрос и обновляет карточку заказа и сводку. На рисунке 13 показан заказ №3, раскрытый администратором; его статус — «Отправлен».')
figure('ui-08-admin-orders.png', 'Рисунок 13 — Управление заказами администратором')

h2('4.8 Управление товарами')
p('Вкладка «Товары» содержит поиск по названию и артикулу, форму новой детали и таблицу всех деталей. Форма позволяет указать название, артикул и категорию; при редактировании эти поля заполняются данными выбранной строки. В таблице выводятся ID, артикул, название, категория, число офферов, суммарное наличие, диапазон цен и действия «Изменить»/«Удалить». На рисунке 14 показан список, начинающийся с последней добавленной детали; общее количество остаётся 302 после удаления тестовой записи.')
figure('ui-09-admin-items.png', 'Рисунок 14 — Управление товарами')

h2('4.9 Управление предложениями')
p('Вкладка «Предложения» позволяет искать по детали, артикулу, поставщику и качеству, добавлять новые предложения и редактировать существующие. Форма содержит выбор детали, поставщика, градацию качества, цену, наличие и срок поставки. Для существующего предложения деталь и поставщик не меняются, а цена, качество, наличие и срок доступны для редактирования. На рисунке 15 показана форма нового предложения и начало таблицы; в подписи указано «Показано 100 из 1379 предложений», поиск помогает найти остальные.')
figure('ui-10-admin-offers.png', 'Рисунок 15 — Управление предложениями поставщиков')

h2('4.10 Порядок запуска')
p('Для запуска требуются Node.js 16.20.2, npm 8.x и установленный сервер MySQL 5.7+ (на macOS 10.13 High Sierra рекомендуется MySQL 5.7). Порядок действий:')
for i, text in enumerate([
    'Установить MySQL, запустить сервер и создать базу autopassport с кодировкой utf8mb4 и collation utf8mb4_unicode_ci, а также пользователя autopassport с правами на эту базу.',
    'Скопировать server/.env.example в server/.env и при необходимости указать DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, PORT, CLIENT_ORIGIN и JWT_SECRET.',
    'В каталоге server выполнить npm install, затем npm run seed (миграции и тестовые данные) и npm run dev — API на http://localhost:5000.',
    'В каталоге client выполнить npm install и npm run dev — приложение на http://localhost:5173. В режиме разработки Vite проксирует /api на порт 5000.',
    'Зарегистрировать пользователя через интерфейс. Чтобы получить администратора, выполнить в server: npm run make-admin -- user@example.com, выйти из аккаунта и войти снова.',
    'Открыть http://localhost:5173 и проверить сценарии покупателя; администратору станет доступна ссылка «Админ-панель» и маршрут /admin.',
    'Для остановки серверов нажать Ctrl+C в соответствующих терминалах. Для сброса тестовых данных использовать npm run seed -- --reset (пользователи сохраняются).',
], 1):
    p(f'{i}. {text}')

# ---------------------------------------------------------------------------
# 5 Тестирование
# ---------------------------------------------------------------------------

h1('5 Тестирование', new_page=True)
h2('5.1 Методика проверки')
p('Проверка выполнялась на отдельной тестовой базе autopassport_admin в MySQL 8.0.34, запущенной на порту 3307. Цель проверки — убедиться, что миграции и seed работают на MySQL, API возвращает корректные данные и статусы, а административные функции ограничены ролью. Использовались три вида проверок: сборка клиента и синтаксическая проверка серверных модулей; HTTP-интеграционные проверки через PowerShell (Invoke-RestMethod) с реальными учётными записями и токенами; сценарии в браузере Microsoft Edge с автоматизацией Playwright и сохранением снимков экрана.')
p('Модульных автотестов в проекте нет. Ручные и полуавтоматические проверки подходят для учебного прототипа, но в дальнейшем тесты следует оформить в отдельный набор (Jest/Supertest для API и Playwright для интерфейса). Тестовые данные создавались заново на временной базе; рабочая база и существующие данные не затрагивались.')

h2('5.2 Проверка сборки')
p('Сборка клиента выполнялась командой npm run build в каталоге client на Node.js 16.20.2. Vite 4.5.14 обработал 123 модуля и сформировал dist. Ошибок компиляции и предупреждений, препятствующих запуску, не обнаружено. Синтаксическая проверка server-файлов node --check также завершилась успешно. Версии зависимостей зафиксированы в package-lock.json; установка серверной части на Node 16 не требует нативной сборки.')

h2('5.3 Проверка миграций и тестовых данных')
p('При первом запуске npm run seed на пустой базе применились три миграции: 001_init.sql, 002_shop.sql, 003_shop_v2.sql. Скрипт сообщил seed applied и вывел объёмы, совпавшие с ожидаемыми (таблица 3). Повторный запуск npm run seed вывел seed already applied, не изменив данные. Команда npm run seed -- --reset вывела data reset и seed applied; после неё пользователь, существовавший до сброса, остался доступен по тому же JWT, а корзина и заказы стали пустыми.')
add_table(
    'Таблица 3 — Состав тестовых данных после seed',
    ['Сущность', 'Количество', 'Примечание'],
    [
        ['Марки автомобилей (car_brands)', '20', 'Lada, Toyota, Volkswagen, BMW и др.'],
        ['Модели (car_models)', '103', '4–6 моделей на марку, с годами выпуска'],
        ['Категории (categories)', '12', 'Двигатель, тормозная система, салон и др.'],
        ['Детали (items)', '302', '56 флагманских и 246 сгенерированных'],
        ['Совместимость (item_compatibility)', '1475', 'Связи деталь — модель'],
        ['Поставщики (provider)', '15', 'Список поставщиков с контактами'],
        ['Предложения (part_offers)', '1379', '3–6 предложений на деталь'],
        ['Поставки (deliveries)', '50', '5 базовых и 45 добавленных'],
        ['История цен (price_history)', '28', 'Записи по популярным деталям'],
    ],
    [6.0, 2.6, 7.9],
    font_size=10.0,
)

h2('5.4 Проверка API и разграничения доступа')
p('Для проверки использовались две учётные записи: admin@autodetali.ru (роль admin после make-admin) и customer@autodetali.ru с именем ivan_petrov (роль user). Сначала обычный пользователь попытался открыть /api/admin/stats — сервер вернул 403. Затем были созданы три заказа покупателя и проверены административные операции. Результаты приведены в таблице 4.')
add_table(
    'Таблица 4 — Проверка разграничения доступа и административных операций',
    ['Проверка', 'Ожидаемый результат', 'Фактический результат'],
    [
        ['GET /api/admin/stats от имени user', '403 Forbidden', '403'],
        ['Ссылка «Админ-панель» у пользователя', 'Отсутствует', '0 ссылок; переход /admin перенаправляет на /'],
        ['GET /api/admin/users', 'Список из 2 пользователей', '2 пользователя: admin, ivan_petrov'],
        ['PATCH роли ivan_petrov: user → admin', '200; роль admin', '200; роль admin'],
        ['PATCH роли ivan_petrov: admin → user при наличии второго администратора', '200', '200; роль user'],
        ['Снятие роли с самого себя', '400', '400'],
        ['PATCH статуса заказа №2 на paid, №3 на shipped', '200; статусы обновлены', '200; paid и shipped'],
        ['POST/PATCH/DELETE тестовой детали', '201/200/200', 'Выполнено; количество снова 302'],
        ['POST/PATCH/DELETE тестового предложения', '201/200/200', 'Выполнено; количество снова 1379'],
        ['DELETE детали №261, входящей в заказ', '409', '409'],
        ['GET /api/admin/items?search=ремень', '10 деталей', '10'],
        ['GET /api/admin/offers?search=ремень&limit=5', '5 показано из 40', '5 из 40'],
        ['GET /api/admin/stats после тестов', 'Пользователи 2, детали 302, офферы 1379, заказы 3', '2 / 302 / 1379 / 3; выручка 3675.04'],
    ],
    [8.2, 4.1, 4.2],
    font_size=9.5,
)
p('Дополнительно проверялись основные маршруты каталога и заказов: поиск «ремень» вернул 10 деталей, фильтр по марке Toyota — 73 детали, карточка детали — от 3 до 6 предложений с разными градациями качества. Корзина с количеством 2 сформировала сумму 3926 ₽, заказ был создан, корзина после оформления стала пустой, а заказ появился в истории пользователя. Эти проверки подтверждают, что переход на MySQL не изменил контракты основных пользовательских сценариев.')

h2('5.5 Проверка интерфейса')
p('В браузере Microsoft Edge (автоматизация Playwright, окно 1440×900, масштаб 1.5) были пройдены сценарии покупателя и администратора. Для покупателя проверялись вход, каталог с пагинацией, поиск по слову «ремень», карточка детали с предложениями, добавление в корзину, корзина и история заказов. Для администратора — наличие ссылки «Админ-панель», вкладки «Обзор», «Пользователи», «Заказы», «Товары», «Предложения», таблицы и формы. Для обычного пользователя проверялось отсутствие административной ссылки и перенаправление с /admin. Результаты сценариев приведены в таблице 5; ошибок в консоли браузера и необработанных исключений не было.')
add_table(
    'Таблица 5 — Проверенные пользовательские и административные сценарии',
    ['Сценарий', 'Что проверялось', 'Результат'],
    [
        ['Вход', 'Форма email/пароль, переход в каталог', 'Успешно; показан каталог (рисунок 6)'],
        ['Каталог', '24 карточки из 302, фильтры и поиск', '24 из 302; поиск «ремень» — 10 карточек (рисунок 7)'],
        ['Карточка детали', 'Совместимые модели, 3 предложения, недоступный оффер', '3 предложения; 2 доступны, 1 «Нет в наличии» (рисунок 8)'],
        ['Корзина', 'Добавление, количество, итог', '1 позиция, количество 2, итог 3926 ₽ (рисунок 9)'],
        ['Заказы пользователя', 'История, раскрытие позиций, статусы', '3 заказа; видны позиции и статусы (рисунок 10)'],
        ['Админ-обзор', '7 карточек и последние заказы', '7 карточек; 2 пользователя, 302 детали, 1379 офферов, 3 заказа (рисунок 11)'],
        ['Админ-пользователи', 'Строки, роли, блокировка собственной роли', '2 пользователя; селект своей роли disabled (рисунок 12)'],
        ['Админ-заказы', 'Раскрытие заказа, выбор статуса', '3 заказа; статус меняется (рисунок 13)'],
        ['Админ-товары', 'Форма, таблица, 302 строки', '302 строки; форма создания/редактирования (рисунок 14)'],
        ['Админ-предложения', 'Форма, поиск, первые 100 строк', '100 из 1379; форма и таблица (рисунок 15)'],
        ['Доступ пользователя', 'Ссылка и прямой переход /admin', 'Ссылки нет; редирект на /'],
    ],
    [3.8, 6.7, 6.0],
    font_size=9.5,
)
p('После удаления созданных при проверке тестовой детали и тестового предложения количество записей вернулось к 302 деталям и 1379 предложениям. Сводка администратора показывает 2 пользователей, 302 детали, 1379 предложений, 3 заказа и выручку 3675.04 ₽ (без отменённых заказов); заказ №1 находится в обработке, №2 оплачен, №3 отправлен. Снимки экрана, включённые в раздел 4, получены в этой же проверке.')

h2('5.6 Выводы по тестированию')
p('Проверка подтвердила работоспособность миграций и seed на MySQL 8.0.34, корректность основных маршрутов каталога, корзины, заказов и административной панели. Разграничение доступа работает на сервере: обычный пользователь не может получить административные данные, даже если вручную обратиться к /api/admin/* или /admin. Операции с товарами и предложениями проходят полный цикл создания, изменения и удаления; ограничения внешних ключей защищают историю заказов. Сборка клиента и браузерные сценарии завершились без ошибок.')

# ---------------------------------------------------------------------------
# Заключение
# ---------------------------------------------------------------------------

h1('Заключение', new_page=True)
p('В ходе курсовой работы разработано веб-приложение магазина автозапчастей «АвтоДеталь» с клиентской витриной и административной панелью. Цель работы достигнута: реализованы регистрация и вход, каталог с поиском и фильтрами, карточка детали с предложениями поставщиков, корзина, оформление и история заказов, справочники поставщиков и поставок. Данные хранятся в MySQL; схема создаётся миграциями, а тестовый набор — идемпотентным скриптом seed.')
p('В ходе работы SQLite заменён на MySQL: добавлен драйвер mysql2, переписаны асинхронные запросы, транзакции, миграции и seed; серверная часть переведена на async/await с обёрткой asyncHandler. Проверка на MySQL 8.0.34 показала совпадение объёмов тестовых данных (20 марок, 103 модели, 12 категорий, 302 детали, 1475 связей совместимости, 15 поставщиков, 1379 предложений, 50 поставок, 28 записей истории цен), успешное применение миграций и корректную работу основных API-маршрутов.')
p('Реализована административная панель: сводка из семи показателей, управление пользователями и ролями, управление статусами заказов, CRUD товаров и предложений поставщиков. Доступ к ней защищён на трёх уровнях: ссылка в навигации показывается только администратору, клиентский маршрут AdminRoute перенаправляет обычного пользователя, а серверные маршруты /api/admin/* требуют JWT и роль admin через middleware requireAdmin. Дополнительно реализованы защита от снятия роли с самого себя и последнего администратора, транзакционная смена ролей, ограничения внешних ключей при удалении связанных сущностей.')
p('Тестирование включало проверку сборки, миграций, API, разграничения доступа и браузерные сценарии. Подтверждены: доступность административных маршрутов только роли admin (403 для обычного пользователя), перенаправление с /admin для пользователя, работа CRUD-операций, сохранение пользователей при сбросе тестовых данных, отсутствие ошибок в консоли браузера. Полученные результаты позволяют использовать приложение как учебный прототип и как основу для дальнейшего развития.')
p('Направления дальнейшей работы: автоматические модульные и интеграционные тесты, загрузка изображений товаров, управление поставщиками и поставками через интерфейс, экспорт отчётов, история действий администратора, интеграция платежей и уведомлений, а также развёртывание в production с HTTPS и отдельным пользователем MySQL с минимальными правами.')

# ---------------------------------------------------------------------------
# Список литературы
# ---------------------------------------------------------------------------

h1('Список литературы', new_page=True)
references = [
    'Node.js Documentation. URL: https://nodejs.org/docs/latest-v16.x/api/ (дата обращения: 18.12.2026).',
    'Express.js Documentation. URL: https://expressjs.com/en/4x/api.html (дата обращения: 18.12.2026).',
    'MySQL 8.0 Reference Manual. URL: https://dev.mysql.com/doc/refman/8.0/en/ (дата обращения: 18.12.2026).',
    'mysql2: MySQL client for Node.js. URL: https://github.com/sidorares/node-mysql2 (дата обращения: 18.12.2026).',
    'React Documentation. URL: https://react.dev/learn (дата обращения: 18.12.2026).',
    'React Router Documentation. URL: https://reactrouter.com/en/6.30.1 (дата обращения: 18.12.2026).',
    'Vite Documentation. URL: https://vitejs.dev/guide/ (дата обращения: 18.12.2026).',
    'JSON Web Token (JWT): RFC 7519. URL: https://www.rfc-editor.org/rfc/rfc7519 (дата обращения: 18.12.2026).',
    'OWASP Password Storage Cheat Sheet. URL: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (дата обращения: 18.12.2026).',
    'bcryptjs. URL: https://www.npmjs.com/package/bcryptjs (дата обращения: 18.12.2026).',
    'MDN Web Docs: HTTP. URL: https://developer.mozilla.org/ru/docs/Web/HTTP (дата обращения: 18.12.2026).',
]
for i, ref in enumerate(references, 1):
    par = doc.add_paragraph(f'{i}. {ref}')
    par.alignment = WD_ALIGN_PARAGRAPH.LEFT

# ---------------------------------------------------------------------------
# Приложение А. Листинги
# ---------------------------------------------------------------------------

h1('Приложение А. Листинги основных модулей', new_page=True)
p('Ниже приведены листинги ключевых файлов проекта на момент завершения работы. Листинги соответствуют текущей версии репозитория; CSS-стили и вспомогательные файлы, не входящие в выбранные модули, в приложение не включены и находятся в репозитории.')
for rel_path in [
    'server/src/migrations/003_shop_v2.sql',
    'server/src/db.js',
    'server/src/middleware/admin.js',
    'server/src/middleware/asyncHandler.js',
    'server/src/routes/admin.js',
    'client/src/api/admin.js',
    'client/src/components/AdminRoute.jsx',
    'client/src/pages/Admin.jsx',
]:
    code_listing(rel_path)

# ---------------------------------------------------------------------------
# Приложение Б. UML-схемы
# ---------------------------------------------------------------------------

h1('Приложение Б. UML-схемы', new_page=True)
p('В приложении повторены UML-схемы из раздела 2 в увеличенном масштабе для удобства чтения.')
figure('uml-01-deployment.png', 'Рисунок Б.1 — Диаграмма развёртывания')
figure('uml-02-usecase.png', 'Рисунок Б.2 — Диаграмма вариантов использования')
figure('uml-03-classes.png', 'Рисунок Б.3 — Диаграмма классов')
figure('uml-04-sequence.png', 'Рисунок Б.4 — Диаграмма последовательности')
figure('uml-05-activity.png', 'Рисунок Б.5 — Диаграмма деятельности')

doc.save(OUT)
print('saved', OUT)
