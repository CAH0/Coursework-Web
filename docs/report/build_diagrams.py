# -*- coding: utf-8 -*-
"""Оригинальные UML-схемы для пояснительной записки «АвтоДеталь»."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent / 'images'
OUT.mkdir(parents=True, exist_ok=True)

BG = (255, 255, 255)
INK = (17, 24, 39)
NAVY = (15, 23, 42)
MUTED = (71, 85, 105)
LINE = (30, 41, 59)
BLUE = (37, 99, 235)
BLUE_FILL = (239, 246, 255)
SOFT = (241, 245, 249)
SLATE = (226, 232, 240)
FONT_DIR = Path('C:/Windows/Fonts')


def font(size, bold=False, italic=False):
    name = 'arialbd.ttf' if bold else 'ariali.ttf' if italic else 'arial.ttf'
    return ImageFont.truetype(str(FONT_DIR / name), size)


def text_lines(draw, text, f, width):
    lines = []
    for paragraph in text.split('\n'):
        words = paragraph.split()
        if not words:
            lines.append('')
            continue
        current = words[0]
        for word in words[1:]:
            candidate = current + ' ' + word
            if draw.textlength(candidate, font=f) <= width:
                current = candidate
            else:
                lines.append(current)
                current = word
        lines.append(current)
    return '\n'.join(lines)


def center_text(draw, box, text, f, fill=INK, spacing=6):
    x0, y0, x1, y1 = box
    wrapped = text_lines(draw, text, f, max(10, (x1 - x0) - 20))
    draw.multiline_text(
        ((x0 + x1) / 2, (y0 + y1) / 2),
        wrapped,
        font=f,
        fill=fill,
        anchor='mm',
        align='center',
        spacing=spacing,
    )


def label(draw, center, text, f, fill=INK, bg=BG, pad=6, border=None):
    box = draw.multiline_textbbox((0, 0), text, font=f, anchor='mm', align='center', spacing=4)
    w = box[2] - box[0] + pad * 2
    h = box[3] - box[1] + pad * 2
    x, y = center
    rect = (x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    draw.rounded_rectangle(rect, radius=5, fill=bg, outline=border, width=2 if border else 0)
    draw.multiline_text((x, y), text, font=f, fill=fill, anchor='mm', align='center', spacing=4)


def dashed_line(draw, p1, p2, fill=LINE, width=2, dash=12, gap=8):
    x1, y1 = p1
    x2, y2 = p2
    dx, dy = x2 - x1, y2 - y1
    dist = (dx * dx + dy * dy) ** 0.5
    if dist == 0:
        return
    ux, uy = dx / dist, dy / dist
    pos = 0
    while pos < dist:
        end = min(pos + dash, dist)
        draw.line(
            [(x1 + ux * pos, y1 + uy * pos), (x1 + ux * end, y1 + uy * end)],
            fill=fill,
            width=width,
        )
        pos += dash + gap


def arrow(draw, p1, p2, fill=LINE, width=3, head=15, dashed=False):
    if dashed:
        dashed_line(draw, p1, p2, fill=fill, width=width)
    else:
        draw.line([p1, p2], fill=fill, width=width)
    x1, y1 = p1
    x2, y2 = p2
    dx, dy = x2 - x1, y2 - y1
    length = (dx * dx + dy * dy) ** 0.5
    if length == 0:
        return
    ux, uy = dx / length, dy / length
    bx, by = x2 - ux * head, y2 - uy * head
    px, py = -uy, ux
    draw.polygon(
        [(x2, y2), (bx + px * head * 0.45, by + py * head * 0.45), (bx - px * head * 0.45, by - py * head * 0.45)],
        fill=fill,
    )


def poly_arrow(draw, points, fill=LINE, width=3, head=15):
    for a, b in zip(points[:-2], points[1:-1]):
        draw.line([a, b], fill=fill, width=width)
    arrow(draw, points[-2], points[-1], fill=fill, width=width, head=head)


# ---------------------------------------------------------------------------
# 1. Диаграмма развёртывания
# ---------------------------------------------------------------------------

def deployment_diagram():
    img = Image.new('RGB', (2200, 1180), BG)
    d = ImageDraw.Draw(img)
    f_stereo = font(21, italic=True)
    f_title = font(30, bold=True)
    f_inner_stereo = font(19, italic=True)
    f_inner = font(23)

    nodes = [
        dict(x=70, y=250, w=560, h=600, title='Компьютер пользователя', inner=[
            ('«executionEnvironment»', 'Веб-браузер (React SPA)'),
            ('«artifact»', 'Статические файлы :5173'),
        ]),
        dict(x=780, y=250, w=660, h=600, title='Сервер приложений', inner=[
            ('«artifact»', 'Express API :5000'),
            ('«artifact»', 'Vite dev server :5173'),
            ('«component»', 'JWT + проверка роли'),
        ]),
        dict(x=1590, y=250, w=560, h=600, title='Сервер базы данных', inner=[
            ('«executionEnvironment»', 'MySQL 8.0 :3306'),
            ('«artifact»', 'База данных autopassport'),
        ]),
    ]

    dx, dy = 28, 28
    for n in nodes:
        x, y, w, h = n['x'], n['y'], n['w'], n['h']
        # задняя грань
        d.polygon([(x, y), (x + dx, y - dy), (x + w + dx, y - dy), (x + w, y)], fill=SOFT, outline=LINE)
        d.polygon([(x + w, y), (x + w + dx, y - dy), (x + w + dx, y + h - dy), (x + w, y + h)], fill=SLATE, outline=LINE)
        d.rectangle((x, y, x + w, y + h), fill=BG, outline=LINE, width=4)
        d.line([(x, y), (x + dx, y - dy), (x + w + dx, y - dy), (x + w + dx, y + h - dy), (x + w, y + h)], fill=LINE, width=4)
        d.line([(x + w, y), (x + w + dx, y - dy)], fill=LINE, width=4)
        d.text((x + 30, y + 24), '«device»', font=f_stereo, fill=INK)
        d.text((x + 30, y + 56), n['title'], font=f_title, fill=NAVY)

        top = y + 135
        for i, (stereo, title) in enumerate(n['inner']):
            iy = top + i * 112
            box = (x + 30, iy, x + w - 30, iy + 86)
            d.rounded_rectangle(box, radius=8, fill=BLUE_FILL, outline=LINE, width=3)
            d.text((x + 50, iy + 14), stereo, font=f_inner_stereo, fill=MUTED)
            d.text((x + 50, iy + 42), title, font=f_inner, fill=NAVY)

    # связи
    arrow(d, (665, 565), (778, 565), head=16)
    label(d, (721, 535), 'HTTP :5173', font(19), fill=MUTED)
    arrow(d, (1478, 565), (1588, 565), head=16)
    label(d, (1533, 535), 'MySQL :3306', font(19), fill=MUTED)

    notes = [
        'Локальная установка: все узлы могут находиться на одном компьютере.',
        'Браузер получает React SPA с Vite :5173; запросы /api проксируются на Express :5000.',
        'Роль администратора выдаётся скриптом makeAdmin; API проверяет JWT и роль user/admin.',
    ]
    for i, note in enumerate(notes):
        d.text((70, 930 + i * 42), note, font=font(22), fill=INK)

    img.save(OUT / 'uml-01-deployment.png', optimize=True)


# ---------------------------------------------------------------------------
# 2. Диаграмма вариантов использования
# ---------------------------------------------------------------------------

def stick_actor(d, cx, top, name, f):
    head_c = (cx, top + 30)
    d.ellipse((head_c[0] - 30, head_c[1] - 30, head_c[0] + 30, head_c[1] + 30), fill=BG, outline=LINE, width=4)
    d.line([(cx, top + 60), (cx, top + 150)], fill=LINE, width=4)
    d.line([(cx - 62, top + 92), (cx + 62, top + 92)], fill=LINE, width=4)
    d.line([(cx, top + 150), (cx - 50, top + 225)], fill=LINE, width=4)
    d.line([(cx, top + 150), (cx + 50, top + 225)], fill=LINE, width=4)
    label(d, (cx, top + 275), name, f, fill=NAVY, bg=BG, pad=4)


def usecase_diagram():
    img = Image.new('RGB', (2200, 1500), BG)
    d = ImageDraw.Draw(img)
    f_case = font(23)
    f_actor = font(25, bold=True)
    boundary = (500, 80, 1750, 1400)
    d.rounded_rectangle(boundary, radius=24, fill=BG, outline=LINE, width=4)
    label(d, (1125, 132), 'Веб-приложение «АвтоДеталь»', font(31, bold=True), fill=NAVY, bg=BG, pad=4)

    left_cases = [
        ('Регистрация', 230),
        ('Вход в систему', 345),
        ('Просмотр каталога', 475),
        ('Поиск и фильтрация', 590),
        ('Просмотр детали\nи предложений', 710),
        ('Корзина и оформление\nзаказа', 845),
        ('История заказов', 975),
        ('Поставщики и история\nпоставок', 1100),
    ]
    right_cases = [
        ('Сводная статистика', 300),
        ('Управление\nпользователями', 430),
        ('Управление заказами', 560),
        ('Управление товарами', 690),
        ('Управление\nпредложениями', 820),
    ]

    # линии ассоциаций (рисуются под овалами)
    guest_origin = (275, 275)
    for name, cy in left_cases[:2]:
        d.line([guest_origin, (540, cy)], fill=MUTED, width=2)

    user_origin = (275, 745)
    for name, cy in left_cases[2:]:
        d.line([user_origin, (540, cy)], fill=MUTED, width=2)

    admin_origin = (1925, 525)
    for name, cy in right_cases:
        d.line([admin_origin, (1700, cy)], fill=MUTED, width=2)

    # овалы
    for name, cy in left_cases:
        d.ellipse((540, cy - 43, 980, cy + 43), fill=BLUE_FILL, outline=LINE, width=3)
        center_text(d, (540, cy - 43, 980, cy + 43), name, f_case, fill=NAVY, spacing=4)

    for name, cy in right_cases:
        d.ellipse((1260, cy - 43, 1700, cy + 43), fill=BLUE_FILL, outline=LINE, width=3)
        center_text(d, (1260, cy - 43, 1700, cy + 43), name, f_case, fill=NAVY, spacing=4)

    stick_actor(d, 220, 180, 'Гость', f_actor)
    stick_actor(d, 220, 650, 'Пользователь', f_actor)
    stick_actor(d, 1980, 430, 'Администратор', f_actor)

    notes = [
        'Администратор — пользователь с ролью admin: ему доступны пользовательские сценарии',
        'и разделы админ-панели. Роль проверяется middleware requireAdmin на сервере.',
    ]
    for i, note in enumerate(notes):
        d.text((70, 1430 + i * 30), note, font=font(21), fill=INK)

    img.save(OUT / 'uml-02-usecase.png', optimize=True)


# ---------------------------------------------------------------------------
# 3. Диаграмма классов
# ---------------------------------------------------------------------------

def class_box(d, cls):
    x, y, w = cls['x'], cls['y'], cls['w']
    title = cls['title']
    attrs = cls['attrs']
    header_h = 50
    row_h = 29
    footer_h = 32
    h = header_h + len(attrs) * row_h + footer_h
    d.rectangle((x, y, x + w, y + h), fill=BG, outline=LINE, width=3)
    d.line([(x, y + header_h), (x + w, y + header_h)], fill=LINE, width=2)
    d.line([(x, y + header_h + len(attrs) * row_h), (x + w, y + header_h + len(attrs) * row_h)], fill=LINE, width=2)
    label(d, (x + w / 2, y + header_h / 2), title, font(25, bold=True), fill=NAVY, bg=BG, pad=2)
    for i, attr in enumerate(attrs):
        d.text((x + 14, y + header_h + 6 + i * row_h), attr, font=font(20), fill=INK)
    return h


def class_diagram():
    img = Image.new('RGB', (2000, 1400), BG)
    d = ImageDraw.Draw(img)
    classes = {
        'User': dict(x=40, y=80, w=280, title='User', attrs=[
            'id : int', 'email : varchar', 'username : varchar', 'role : varchar']),
        'Order': dict(x=390, y=80, w=300, title='Order', attrs=[
            'order_id : int', 'user_id : int', 'created_at : datetime', 'status : varchar', 'total_price : decimal']),
        'OrderItem': dict(x=760, y=80, w=300, title='OrderItem', attrs=[
            'order_item_id : int', 'order_id : int', 'offer_id : int', 'quantity : int', 'price_at_order : decimal']),
        'Offer': dict(x=1130, y=80, w=340, title='Offer', attrs=[
            'offer_id : int', 'item_id : int', 'provider_id : int', 'price : decimal', 'quality_grade : varchar',
            'quality_score : int', 'stock : int', 'delivery_days : int']),
        'Provider': dict(x=1540, y=80, w=400, title='Provider', attrs=[
            'p_user_ID : int', 'p_name : varchar', 'p_address : varchar', 'p_phone : varchar']),
        'CartItem': dict(x=40, y=560, w=280, title='CartItem', attrs=[
            'cart_item_id : int', 'user_id : int', 'offer_id : int', 'quantity : int']),
        'Category': dict(x=390, y=560, w=280, title='Category', attrs=[
            'category_id : int', 'name : varchar']),
        'Item': dict(x=760, y=560, w=300, title='Item', attrs=[
            'i_item_ID : int', 'i_name : varchar', 'i_number : varchar', 'category_id : int']),
        'CarModel': dict(x=1130, y=560, w=300, title='CarModel', attrs=[
            'model_id : int', 'brand_id : int', 'name : varchar', 'year_from : int', 'year_to : int']),
        'CarBrand': dict(x=1540, y=560, w=400, title='CarBrand', attrs=[
            'brand_id : int', 'name : varchar']),
        'PriceHistory': dict(x=390, y=1040, w=340, title='PriceHistory', attrs=[
            'ph_record : int', 'ph_item_ID : int', 'ph_date : date', 'ph_old_price : decimal', 'ph_new_price : decimal']),
        'Delivery': dict(x=760, y=1040, w=320, title='Delivery', attrs=[
            'd_delivery_ID : int', 'd_provider_ID : int', 'd_item_ID : int', 'd_date : date',
            'd_quantity : int', 'd_price : decimal']),
    }
    heights = {k: 50 + len(v['attrs']) * 29 + 32 for k, v in classes.items()}

    # Ассоциации: (точки, подпись, позиция подписи)
    connectors = [
        ([(320, 180), (390, 180)], '1 : *', (355, 160)),
        ([(690, 180), (760, 180)], '1 : *', (725, 160)),
        ([(1060, 180), (1130, 180)], '1 : *', (1095, 160)),
        ([(1470, 180), (1540, 180)], '* : 1', (1505, 160)),
        ([(180, 278), (180, 560)], '1 : *', (200, 430)),
        ([(320, 720), (715, 720), (715, 330), (1130, 330)], '1 : *', (350, 700)),
        ([(1300, 80 + heights['Offer']), (1300, 470), (910, 470), (910, 560)], '* : 1', (1040, 450)),
        ([(760, 640), (670, 640)], '* : 1', (715, 620)),
        ([(1060, 640), (1130, 640)], 'M:N', (1095, 620)),
        ([(1430, 640), (1540, 640)], '* : 1', (1485, 620)),
        ([(910, 560 + heights['Item']), (920, 1040)], '* : 1', (930, 860)),
        ([(800, 560 + heights['Item']), (800, 900), (560, 900), (560, 1040)], '* : 1', (575, 880)),
        ([(1940, 180), (1978, 180), (1978, 1120), (1080, 1120)], '* : 1', (1510, 1100)),
    ]
    for points, name, pos in connectors:
        for a, b in zip(points[:-1], points[1:]):
            d.line([a, b], fill=LINE, width=3)
        label(d, pos, name, font(18), fill=MUTED, pad=3)

    for cls in classes.values():
        class_box(d, cls)

    note = 'Связь M:N между Item и CarModel реализована таблицей item_compatibility (item_id, model_id).'
    d.text((40, 1352), note, font=font(20), fill=INK)

    img.save(OUT / 'uml-03-classes.png', optimize=True)


# ---------------------------------------------------------------------------
# 4. Диаграмма последовательности
# ---------------------------------------------------------------------------

def sequence_diagram():
    img = Image.new('RGB', (2200, 1420), BG)
    d = ImageDraw.Draw(img)
    participants = [
        dict(name='Администратор', cx=240, w=230, bar=None),
        dict(name='React Admin UI', cx=650, w=300, bar=(170, 1160)),
        dict(name='Express API', cx=1070, w=270, bar=(230, 1080)),
        dict(name='JWT + RBAC', cx=1470, w=260, bar=(380, 710)),
        dict(name='MySQL', cx=1870, w=230, bar=(470, 990)),
    ]
    # линии жизни
    for p in participants:
        dashed_line(d, (p['cx'], 135), (p['cx'], 1330), fill=(100, 116, 139), width=2, dash=10, gap=7)

    # полосы активации
    for p in participants:
        if p['bar']:
            y0, y1 = p['bar']
            d.rectangle((p['cx'] - 9, y0, p['cx'] + 9, y1), fill=BLUE_FILL, outline=BLUE, width=2)

    # заголовки участников
    for p in participants:
        box = (p['cx'] - p['w'] / 2, 55, p['cx'] + p['w'] / 2, 125)
        d.rounded_rectangle(box, radius=8, fill=SLATE, outline=LINE, width=3)
        center_text(d, box, p['name'], font(24, bold=True), fill=NAVY)

    def edge(p, direction):
        # direction: 'right' — начало справа от центра, 'left' — слева
        if p['bar']:
            return p['cx'] + (9 if direction == 'right' else -9)
        return p['cx']

    def message(y, src, dst, text, dashed=False):
        # src/dst — индексы участников
        a = participants[src]
        b = participants[dst]
        if dst > src:
            x1 = edge(a, 'right')
            x2 = edge(b, 'left')
        else:
            x1 = edge(a, 'left')
            x2 = edge(b, 'right')
        arrow(d, (x1, y), (x2, y), fill=INK, width=3, head=15, dashed=dashed)
        label(d, ((x1 + x2) / 2, y - 30), text, font(20), fill=INK, pad=4)

    message(215, 0, 1, 'выбирает новый статус заказа')
    message(305, 1, 2, 'PATCH /api/admin/orders/:id/status\nJWT, { status }')
    message(395, 2, 3, 'проверить JWT и роль')
    message(485, 3, 4, 'SELECT role FROM users\nWHERE id = ?')
    message(575, 4, 3, "role = 'admin'", dashed=True)
    message(665, 3, 2, 'req.user.role = admin', dashed=True)
    message(755, 2, 4, 'UPDATE orders SET status = ?')
    message(845, 2, 4, 'SELECT order + order_items')
    message(935, 4, 2, 'обновлённый заказ', dashed=True)
    message(1025, 2, 1, '200 OK { data: order }', dashed=True)
    message(1115, 1, 0, 'toast и обновление карточки', dashed=True)

    notes = [
        'Допустимые статусы: pending, paid, shipped, completed, cancelled.',
        'При отсутствии JWT API возвращает 401, при role ≠ admin — 403.',
    ]
    d.rectangle((50, 1255, 1325, 1370), fill=BG)
    for i, note in enumerate(notes):
        d.text((70, 1280 + i * 38), note, font=font(22), fill=INK)

    img.save(OUT / 'uml-04-sequence.png', optimize=True)


# ---------------------------------------------------------------------------
# 5. Диаграмма деятельности
# ---------------------------------------------------------------------------

def activity_diagram():
    img = Image.new('RGB', (2000, 1520), BG)
    d = ImageDraw.Draw(img)
    f_action = font(24)
    f_decision = font(24, bold=False)
    f_small = font(22, bold=True)

    def action(y, h, text, x=670, w=660):
        box = (x, y, x + w, y + h)
        d.rounded_rectangle(box, radius=14, fill=BLUE_FILL, outline=LINE, width=3)
        center_text(d, box, text, f_action, fill=NAVY, spacing=4)

    def decision(cy, text):
        d.polygon([(1000, cy - 68), (1180, cy), (1000, cy + 68), (820, cy)], fill=BG, outline=LINE, width=3)
        center_text(d, (830, cy - 38, 1170, cy + 38), text, f_decision, fill=NAVY)

    def end_node(cx, cy, outer=24):
        d.ellipse((cx - outer, cy - outer, cx + outer, cy + outer), fill=BG, outline=NAVY, width=4)
        d.ellipse((cx - outer * 0.55, cy - outer * 0.55, cx + outer * 0.55, cy + outer * 0.55), fill=NAVY)

    # Start
    d.ellipse((980, 40, 1020, 80), fill=NAVY, outline=NAVY)
    arrow(d, (1000, 80), (1000, 112))

    action(112, 74, 'Пользователь нажимает\n«Оформить заказ»')
    arrow(d, (1000, 186), (1000, 228))
    action(228, 74, 'POST /api/shop/orders\n(JWT в заголовке Authorization)')
    arrow(d, (1000, 302), (1000, 340))
    decision(405, 'JWT действителен?')

    # negative JWT branch
    label(d, (1080, 388), 'нет', f_small)
    arrow(d, (1180, 405), (1420, 405))
    action(377, 56, '401 Unauthorized', x=1420, w=380)
    arrow(d, (1610, 433), (1610, 505))
    end_node(1610, 530)

    # main JWT branch
    label(d, (1018, 500), 'да', f_small)
    arrow(d, (1000, 473), (1000, 520))
    action(520, 74, 'Получить корзину пользователя\nSELECT cart_items ...')
    arrow(d, (1000, 594), (1000, 628))
    decision(695, 'Корзина не пуста?')

    # empty cart branch
    label(d, (902, 678), 'нет', f_small)
    arrow(d, (820, 695), (600, 695))
    action(667, 56, '400 Cart is empty', x=220, w=380)
    arrow(d, (410, 723), (410, 795))
    end_node(410, 820)

    # main checkout branch
    label(d, (1018, 790), 'да', f_small)
    arrow(d, (1000, 763), (1000, 808))
    action(808, 56, 'BEGIN TRANSACTION')
    arrow(d, (1000, 864), (1000, 892))
    action(892, 74, 'Создать заказ и позиции\norders, order_items (снапшот цены)')
    arrow(d, (1000, 966), (1000, 994))
    action(994, 74, 'Удалить корзину пользователя\nDELETE FROM cart_items')
    arrow(d, (1000, 1068), (1000, 1096))
    action(1096, 56, 'COMMIT')
    arrow(d, (1000, 1152), (1000, 1180))
    action(1180, 56, 'Вернуть заказ, 201 Created')
    arrow(d, (1000, 1236), (1000, 1264))
    action(1264, 74, 'Редирект на /orders,\ntoast «Заказ оформлен»')
    arrow(d, (1000, 1338), (1000, 1380))
    end_node(1000, 1410, outer=24)

    d.text((70, 1472), 'При ошибке транзакция откатывается (ROLLBACK), корзина остаётся без изменений.',
           font=font(20), fill=INK)

    img.save(OUT / 'uml-05-activity.png', optimize=True)


if __name__ == '__main__':
    deployment_diagram()
    usecase_diagram()
    class_diagram()
    sequence_diagram()
    activity_diagram()
    print('diagrams written to', OUT)
