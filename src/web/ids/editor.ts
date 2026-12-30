// Card editor. Default designs are the project's own ids/templates/id-N-front.svg and id-N-back.svg.
const RENDER_WIDTH = 486;
const RENDER_HEIGHT = 306;
const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 630;

const mockTemplate = (card: number, side: number) =>
  ID_TEMPLATES['id-' + (card + 1) + '-' + (side ? 'back' : 'front')];
const mockCardNames = ['Иргэний үнэмлэx', 'Жолоодоx эрхийн үнэмлэx'];
const mockCardCount = mockCardNames.length;

type MockLayer = {
  id: string;
  kind: 'text' | 'image' | 'rect' | 'ellipse';
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  opacity: number;
  fill: string;
  text?: string;
  font?: string;
  size?: number;
  bold?: boolean;
  src?: string;
  iw?: number;
  ih?: number;
  zoom?: number;
  panX?: number;
  panY?: number;
};

type MockCards = Record<string, Record<string, MockLayer[]>>;

const mockFonts = ['sans-serif', 'serif', 'monospace', 'Arial', 'Georgia', 'Verdana', 'Tahoma'];
const mockCache = new WeakMap<object, MockCards>();
const mockClone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const mockClamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

function mockDefault(side: number): MockLayer[] {
  return mockNames(side).map((text, i) => ({
    id: mockValueId(side, i),
    kind: 'text',
    text,
    x: side ? 60 : 300,
    y: 130 + i * 70,
    w: 100,
    h: 50,
    angle: 0,
    opacity: 1,
    fill: '#183f79',
    font: 'sans-serif',
    size: 27,
    bold: false,
  }));
}

function mockSaved(): MockCards {
  if (!person) return {};
  let cards = mockCache.get(person);
  if (!cards) {
    cards = {};
    try {
      const stored = JSON.parse(localStorage.getItem('mock-ids:' + String(person.login)) || '{}');
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) cards = stored;
    } catch {}
    mockCache.set(person, cards);
  }
  return cards;
}

function mockHas(card: number) {
  return Object.keys(mockSaved()[card] || {}).length > 0;
}

// An uploaded photo wins over a template nobody has edited.
function mockShows(card: number) {
  return (
    !!person &&
    card < mockCardCount &&
    (mockHas(card) || (!!mockTemplate(card, 0) && !person.album?.[card]))
  );
}

function mockLayers(cards: MockCards, card: number, side: number): MockLayer[] {
  return cards[card]?.[side] || mockDefault(side);
}

// Photos may hang over any edge; 40 units stay on the card so they can be grabbed again.
function mockPlace(l: MockLayer, x: number, y: number) {
  const image = l.kind === 'image';
  return {
    x: mockClamp(x, image ? 40 - l.w : 0, image ? CANVAS_WIDTH - 40 : CANVAS_WIDTH),
    y: mockClamp(y, image ? 40 - l.h : 0, image ? CANVAS_HEIGHT - 70 : CANVAS_HEIGHT),
  };
}

function mockCropBox(l: MockLayer) {
  const w = mockClamp(l.w, 1, CANVAS_WIDTH);
  const h = mockClamp(l.h, 1, CANVAS_HEIGHT);
  const iw = l.iw || w;
  const ih = l.ih || h;
  const scale = Math.max(w / iw, h / ih) * mockClamp(l.zoom || 1, 1, 5);
  const rw = iw * scale;
  const rh = ih * scale;
  const dx = Math.max(0, (rw - w) / 2);
  const dy = Math.max(0, (rh - h) / 2);
  return {
    w,
    h,
    rw,
    rh,
    dx,
    dy,
    x: -dx + mockClamp(l.panX || 0, -1, 1) * dx,
    y: -dy + mockClamp(l.panY || 0, -1, 1) * dy,
  };
}

async function mockImageDimensions(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw Error('Image dimensions');
  return { iw: image.naturalWidth, ih: image.naturalHeight };
}

function mockMarkup(layer: MockLayer, selected = false, editing = false): string {
  const { x, y } = mockPlace(layer, layer.x, layer.y);
  const w = mockClamp(layer.w, 1, CANVAS_WIDTH);
  const h = mockClamp(layer.h, 1, CANVAS_HEIGHT);
  const opacity = mockClamp(layer.opacity, 0, 1);
  const angle = mockClamp(layer.angle, -180, 180);
  const fill = /^#[0-9a-f]{6}$/i.test(layer.fill) ? layer.fill : '#183f79';
  let content = '';
  let bw = w;
  let bh = h;

  if (layer.kind === 'text') {
    const size = mockClamp(layer.size || 30, 8, 160);
    const font = mockFonts.includes(layer.font || '') ? layer.font : 'sans-serif';
    const value = String(layer.text || '').slice(0, 160);
    bw = Math.max(size * 0.7, value.length * size * 0.66);
    bh = size * 1.25;
    content =
      '<text class="mock-text" x="0" y="' +
      size +
      '" font-family="' +
      esc(font) +
      '" font-size="' +
      size +
      '" font-weight="' +
      (layer.bold ? 'bold' : 'normal') +
      '" fill="' +
      fill +
      '" xml:space="preserve">' +
      esc(value) +
      '</text>';
  } else if (layer.kind === 'image') {
    const src = String(layer.src || '');
    if (/^data:image\/(?:svg\+xml|jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) {
      const c = mockCropBox(layer);
      if (!layer.iw || !layer.ih) {
        content =
          '<image width="' +
          w +
          '" height="' +
          h +
          '" preserveAspectRatio="xMidYMid slice" href="' +
          src +
          '" xlink:href="' +
          src +
          '"/>';
      } else {
        content =
          '<svg width="' +
          c.w +
          '" height="' +
          c.h +
          '" viewBox="0 0 ' +
          c.w +
          ' ' +
          c.h +
          '" overflow="hidden">' +
          '<image x="' +
          c.x +
          '" y="' +
          c.y +
          '" width="' +
          c.rw +
          '" height="' +
          c.rh +
          '" preserveAspectRatio="none" href="' +
          src +
          '" xlink:href="' +
          src +
          '"/></svg>';
      }
    }
  } else if (layer.kind === 'ellipse') {
    content =
      '<ellipse cx="' +
      w / 2 +
      '" cy="' +
      h / 2 +
      '" rx="' +
      w / 2 +
      '" ry="' +
      h / 2 +
      '" fill="' +
      fill +
      '"/>';
  } else {
    content = '<rect width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
  }

  const hit = editing
    ? '<rect class="mock-hit" width="' + bw + '" height="' + bh + '" fill="transparent"/>'
    : '';
  const outline = editing
    ? '<rect class="mock-outline" width="' + bw + '" height="' + bh + '" fill="none"/>'
    : '';
  const handle =
    editing && selected && layer.kind === 'image'
      ? '<g class="mock-resize"><circle cx="' +
        (w - 16) +
        '" cy="' +
        (h - 16) +
        '" r="34" fill="transparent"/><circle cx="' +
        (w - 16) +
        '" cy="' +
        (h - 16) +
        '" r="14" fill="#0074ff" stroke="#fff" stroke-width="4"/></g>'
      : '';

  return (
    '<g ' +
    (editing
      ? 'data-layer="' + esc(layer.id) + '" class="mock-layer' + (selected ? ' selected' : '') + '" '
      : '') +
    'transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    angle +
    ')" opacity="' +
    opacity +
    '">' +
    hit +
    content +
    outline +
    handle +
    '</g>'
  );
}

const mockDesignId = (side: number) => (side ? 'back-design' : 'design');
const mockEditId = (side: number, i: number) => (side ? 'back-' : '') + 'edit-' + i;

function mockDesign(layers: MockLayer[], card: number, side: number) {
  const own = layers.find((l) => l.id === mockDesignId(side))?.src;
  const source = own
    ? new TextDecoder().decode(Uint8Array.from(atob(own.split(',')[1]), (c) => c.charCodeAt(0)))
    : mockTemplate(card, side) ||
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        CANVAS_WIDTH +
        ' ' +
        CANVAS_HEIGHT +
        '"/>';
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const texts: Text[] = [];
  const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.data.trim() && node.parentElement?.closest('text')) texts.push(node);
  }
  return { doc, texts };
}

// The design is drawn as an image, so scripts and links inside it never run.
function mockBase(layers: MockLayer[], card: number, side: number) {
  const { doc, texts } = mockDesign(layers, card, side);
  texts.forEach((node, i) => {
    const edit = layers.find((l) => l.id === mockEditId(side, i));
    if (edit) node.data = edit.text || '';
  });
  const src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(doc));
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' +
    CANVAS_WIDTH +
    ' ' +
    CANVAS_HEIGHT +
    '" width="' +
    RENDER_WIDTH +
    '" height="' +
    RENDER_HEIGHT +
    '" style="width:' +
    RENDER_WIDTH +
    'px;height:' +
    RENDER_HEIGHT +
    'px;display:block">' +
    '<defs><clipPath id="design-clip"><rect width="' +
    CANVAS_WIDTH +
    '" height="' +
    CANVAS_HEIGHT +
    '" rx="26"/></clipPath></defs><g clip-path="url(#design-clip)">' +
    '<rect width="' +
    CANVAS_WIDTH +
    '" height="' +
    CANVAS_HEIGHT +
    '" fill="#fff"/><image width="' +
    CANVAS_WIDTH +
    '" height="' +
    CANVAS_HEIGHT +
    '" href="' +
    esc(src) +
    '"/><!-- LAYERS --><!-- END LAYERS -->' +
    '</g></svg>'
  );
}

const mockAdded = (l: MockLayer) => /^(?:back-)?text-\d+$/.test(l.id);

// The extra fields are only for designs that have no text of their own.
function mockVisible(layers: MockLayer[], card: number, side: number) {
  const ownText = mockDesign(layers, card, side).texts.length > 0;
  return layers.filter((l) =>
    l.id === mockPhotoId(side)
      ? !!l.iw
      : mockAdded(l) || (!ownText && /^(?:back-)?value-\d+$/.test(l.id))
  );
}

function mockSvg(layers: MockLayer[], card: number, side: number, selected = '', editing = false) {
  const content = mockVisible(layers, card, side)
    .map((l) => mockMarkup(l, l.id === selected, editing))
    .join('');
  return mockBase(layers, card, side).replace(/<!-- LAYERS -->[\s\S]*?<!-- END LAYERS -->/, () =>
    editing ? '<g class="mock-edit-layers">' + content + '</g>' : content
  );
}

function mockCardSrc(card: number, side = 0) {
  return (
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(mockSvg(mockLayers(mockSaved(), card, side), card, side))
  );
}

function mockAdjustTextBounds(stage: Element) {
  for (const group of $$('.mock-layer', stage)) {
    const t = $('.mock-text', group) as SVGGraphicsElement | null;
    if (!t) continue;
    try {
      const b = t.getBBox();
      for (const r of $$('.mock-hit,.mock-outline', group)) {
        r.setAttribute('x', String(b.x));
        r.setAttribute('y', String(b.y));
        r.setAttribute('width', String(Math.max(12, b.width)));
        r.setAttribute('height', String(Math.max(12, b.height)));
      }
    } catch {}
  }
}

async function mockReadSvg(file: File, max = 400000): Promise<string> {
  if (file.size > max) throw Error('SVG size');
  const source = await file.text();
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg')
    throw Error('SVG format');
  const bytes = new TextEncoder().encode(source);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return 'data:image/svg+xml;base64,' + btoa(binary);
}

async function mockReadImage(file: File): Promise<string> {
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg'))
    return mockReadSvg(file);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2000000)
    throw Error('Image format');
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('Image'));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = src;
  await image.decode();
  return src;
}

function mockShowProfile(card: number) {
  const position = profileSlots().indexOf(card);
  if (position >= 0) selected = position;
  offsets[3] = 0;
  rootTab(3);
}

const mockFieldNames = ['Овог', 'Эцэг эхийн нэр', 'Нэр', 'Хүйс', 'Огноо', 'Дугаар'];
function mockNames(side: number) {
  return side ? ['Олгосон огноо', 'Дуусах огноо', 'Тэмдэглэл'] : mockFieldNames;
}
const mockValueId = (side: number, i: number) => (side ? 'back-value-' : 'value-') + i;
const mockPhotoId = (side: number) => (side ? 'back-portrait' : 'portrait');

function mockupEditorPage(index = 0) {
  let card = Number.isInteger(index) && index >= 0 && index < mockCardCount ? index : 0;
  let side = 0;
  let selected = 'value-0';
  let drag: any = null;
  let cropMode = false;
  let drafts: MockCards = mockClone(mockSaved());

  function face(): MockLayer[] {
    if (!drafts[card]) drafts[card] = {};
    return (drafts[card][side] ||= mockDefault(side));
  }

  const layer = (id: string) => face().find((l) => l.id === id);
  const node = sub(
    'Мэдээлэл засах',
    '<div class="mock-studio">' +
      '<div class="card mock-preview"><label>Загвар<select class="mock-card-select">' +
      mockCardNames.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') +
      '</select></label><div class="mock-sides"><button type="button" data-face="0">Урд тал</button><button type="button" data-face="1">Ар тал</button></div>' +
      '<div class="mock-stage" tabindex="0" aria-label="SVG засварлах талбар" style="width:' +
      RENDER_WIDTH +
      'px;height:' +
      RENDER_HEIGHT +
      'px;overflow:hidden"></div>' +
      '<small>Текст эсвэл зургийг чирж байрлуулна. Сумтай товчоор нарийн хөдөлгөнө.</small></div>' +
      '<div class="card mock-tools"><h3>Картын мэдээлэл</h3><div class="mock-fields"></div><div class="mock-actions"><button type="button" class="mock-add-text">+ Текст нэмэх</button></div>' +
      '<label class="mock-upload"><span class="mock-photo-label">Цээж зураг оруулах</span><input class="mock-photo" type="file" accept=".svg,image/svg+xml,image/jpeg,image/png,image/webp"></label>' +
      '<label class="mock-upload"><span>Өөрийн SVG загвар оруулах</span><input class="mock-design" type="file" accept=".svg,image/svg+xml"></label>' +
      '<small>Загвар зөвхөн энэ төхөөрөмжид хадгалагдана.</small>' +
      '<p class="mock-error" role="alert" hidden></p></div>' +
      '<div class="card mock-tools"><h3>Фонт ба байрлал</h3><label>Фонт засах талбар<select class="mock-font-field"></select></label><div class="mock-inspector"></div></div>' +
      '<div class="mock-actions"><button type="button" class="mock-reset">Анхны загвар</button>' +
      '<button type="button" class="mock-export">SVG татах</button></div>' +
      '<button type="button" class="primary mock-save">Хадгалах · Профайлд харуулах</button></div>'
  );

  const stage = $('.mock-stage', node);
  const fields = $('.mock-fields', node);
  const inspector = $('.mock-inspector', node);
  const error = $('.mock-error', node);
  const chooseCard = $('.mock-card-select', node);
  const photo = $('.mock-photo', node) as HTMLInputElement;
  const fontField = $('.mock-font-field', node) as HTMLSelectElement;
  const texts = () => mockDesign(face(), card, side).texts;

  function fontOptions() {
    const own = texts().length > 0;
    const list = mockVisible(face(), card, side).filter((l) => l.kind === 'text');
    fontField.innerHTML = list
      .map(
        (l) =>
          '<option value="' +
          l.id +
          '">' +
          esc(
            mockAdded(l)
              ? l.text || 'Текст'
              : mockNames(side)[Number(l.id.split('-').pop())]
          ) +
          '</option>'
      )
      .join('');
    fontField.parentElement!.hidden = own && !list.length;
  }

  let stageFace = '';

  function preview() {
    const key = card + '-' + side;
    const group = $('.mock-edit-layers', stage);
    if (stageFace === key && group) {
      group.innerHTML = mockVisible(face(), card, side)
        .map((l) => mockMarkup(l, l.id === selected, true))
        .join('');
    } else {
      stage.innerHTML = mockSvg(face(), card, side, selected, true);
      stageFace = key;
    }
    const svg = $('svg', stage) as SVGSVGElement | null;
    if (svg) {
      svg.setAttribute('width', String(RENDER_WIDTH));
      svg.setAttribute('height', String(RENDER_HEIGHT));
      svg.style.width = `${RENDER_WIDTH}px`;
      svg.style.height = `${RENDER_HEIGHT}px`;
      svg.setAttribute('aria-label', mockCardNames[card]);
    }
    mockAdjustTextBounds(stage);
  }

  function field(label: string, key: string, value: any, type = 'number', attrs = '') {
    return (
      '<label>' +
      label +
      '<input data-prop="' +
      key +
      '" type="' +
      type +
      '" value="' +
      esc(value) +
      '" ' +
      attrs +
      '></label>'
    );
  }

  function inspect() {
    const l = mockVisible(face(), card, side).find((l) => l.id === selected);
    if (!l) {
      inspector.innerHTML = '<p>Текст эсвэл зураг сонгоно уу.</p>';
      return;
    }
    let html = '';
    if (l.kind === 'text') {
      fontField.value = l.id;
      html +=
        '<label>Фонт<select data-prop="font">' +
        mockFonts
          .map((f) => '<option' + (f === l.font ? ' selected' : '') + '>' + f + '</option>')
          .join('') +
        '</select></label>';
      html += field('Үсгийн хэмжээ', 'size', l.size || 27, 'number', 'min="8" max="160"');
      html += field('Өнгө', 'fill', l.fill, 'color');
      html +=
        '<label class="mock-check"><input data-prop="bold" type="checkbox" ' +
        (l.bold ? 'checked' : '') +
        '> Тод</label>';
    }
    html += field('X', 'x', l.x) + field('Y', 'y', l.y);
    if (l.kind === 'image') {
      html +=
        field('Өргөн', 'w', l.w, 'number', 'min="1" max="' + CANVAS_WIDTH + '"') +
        field('Өндөр', 'h', l.h, 'number', 'min="1" max="' + CANVAS_HEIGHT + '"');
      html +=
        '<button type="button" class="mock-crop-toggle" aria-pressed="' +
        cropMode +
        '">Зураг тайрах</button>';
      if (cropMode) {
        const slider = (label: string, key: string, value: number, min: number, max: number, step: number) =>
          '<label>' +
          label +
          '<input data-prop="' +
          key +
          '" type="range" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '" value="' +
          value +
          '"></label>';
        html +=
          slider('Томруулах', 'zoom', l.zoom || 1, 1, 5, 0.05) +
          slider('Зүүн / баруун', 'panX', l.panX || 0, -1, 1, 0.01) +
          slider('Дээш / доош', 'panY', l.panY || 0, -1, 1, 0.01);
        html += '<p class="mock-crop-help">Зургийн дотор чирж тайрах хэсгийг тохируулна.</p>';
      }
    }
    html += field('Эргүүлэх °', 'angle', l.angle, 'number', 'min="-180" max="180"');
    inspector.innerHTML = html;
  }

  function select(id: string) {
    selected = id;
    preview();
    inspect();
  }

  function renderFields() {
    const own = texts();
    const list = own.length
      ? own.map((node, i) => [node.data.trim(), layer(mockEditId(side, i))?.text ?? node.data])
      : mockNames(side).map((name, i) => [name, layer(mockValueId(side, i))?.text || '']);
    fields.innerHTML =
      list
        .map(
          ([name, value], i) =>
            '<label>' +
            esc(name) +
            '<input type="text" data-value="' +
            i +
            '" maxlength="160" value="' +
            esc(value) +
            '"></label>'
        )
        .join('') +
      face()
        .filter(mockAdded)
        .map(
          (l) =>
            '<div><label>Нэмсэн текст<input type="text" data-text="' +
            esc(l.id) +
            '" maxlength="160" value="' +
            esc(l.text || '') +
            '"></label>' +
            '<div class="mock-actions"><button type="button" data-remove="' +
            esc(l.id) +
            '">Устгах</button></div></div>'
        )
        .join('');
  }

  function refresh() {
    chooseCard.value = String(card);
    $('.mock-photo-label', node).textContent = side
      ? 'Ар талын зураг оруулах'
      : 'Цээж зураг оруулах';
    for (const b of $$('.mock-sides button', node)) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.face) === side));
    }
    face();
    fontOptions();
    renderFields();
    preview();
    inspect();
  }

  chooseCard.onchange = () => {
    card = Number(chooseCard.value);
    side = 0;
    selected = 'value-0';
    cropMode = false;
    refresh();
  };

  for (const b of $$('.mock-sides button', node)) {
    b.onclick = () => {
      side = Number(b.dataset.face);
      selected = mockValueId(side, 0);
      cropMode = false;
      refresh();
    };
  }

  fontField.onchange = () => select(fontField.value);

  fields.addEventListener('focusin', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.dataset.text) select(input.dataset.text);
    else if (input.dataset.value !== undefined && !texts().length)
      select(mockValueId(side, Number(input.dataset.value)));
  });

  fields.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    const i = Number(input.dataset.value);
    if (input.dataset.text) {
      layer(input.dataset.text)!.text = input.value;
      preview();
      return;
    }
    if (texts().length) {
      const id = mockEditId(side, i);
      const old = layer(id);
      if (old) old.text = input.value;
      else
        face().push({
          id,
          kind: 'text',
          text: input.value,
          x: 0,
          y: 0,
          w: 1,
          h: 1,
          angle: 0,
          opacity: 1,
          fill: '#183f79',
        });
      stageFace = '';
      preview();
      return;
    }
    const l = layer(mockValueId(side, i));
    if (l) {
      l.text = input.value;
      preview();
    }
  });

  $('.mock-add-text', node).onclick = () => {
    const added = face().filter(mockAdded);
    const prefix = side ? 'back-text-' : 'text-';
    const n = Math.max(-1, ...added.map((l) => Number(l.id.split('-').pop()))) + 1;
    face().push({
      id: prefix + n,
      kind: 'text',
      text: 'Текст',
      x: 400,
      y: mockClamp(120 + added.length * 45, 0, CANVAS_HEIGHT - 80),
      w: 100,
      h: 50,
      angle: 0,
      opacity: 1,
      fill: '#183f79',
      font: 'sans-serif',
      size: 27,
      bold: false,
    });
    selected = prefix + n;
    cropMode = false;
    refresh();
    $('[data-text="' + selected + '"]', fields)?.focus();
  };

  fields.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).dataset.remove;
    if (!id) return;
    drafts[card][side] = face().filter((l) => l.id !== id);
    selected = mockValueId(side, 0);
    refresh();
  });

  photo.onchange = async () => {
    const file = photo.files?.[0];
    const c = card;
    const s = side;
    photo.value = '';
    if (!file) return;
    try {
      const src = await mockReadImage(file);
      if (!node.isConnected || card !== c || side !== s) return;
      const dimensions = await mockImageDimensions(src);
      if (!node.isConnected || card !== c || side !== s) return;
      const id = mockPhotoId(side);
      let l = layer(id);
      if (!l) {
        l = {
          id,
          kind: 'image',
          x: 395,
          y: 160,
          w: 210,
          h: 265,
          angle: 0,
          opacity: 1,
          fill: '#183f79',
        };
        face().push(l);
      }
      Object.assign(l, dimensions, { src, zoom: 1, panX: 0, panY: 0 });
      error.hidden = true;
      cropMode = false;
      select(id);
    } catch {
      error.textContent = 'SVG, JPG, PNG эсвэл WebP зураг сонгоно уу.';
      error.hidden = false;
    }
  };

  const designInput = $('.mock-design', node) as HTMLInputElement;
  designInput.onchange = async () => {
    const file = designInput.files?.[0];
    const c = card;
    const s = side;
    designInput.value = '';
    if (!file) return;
    try {
      const src = await mockReadSvg(file, 1000000);
      const image = new Image();
      image.src = src;
      await image.decode();
      if (!node.isConnected || card !== c || side !== s) return;
      const id = mockDesignId(side);
      const edit = new RegExp('^' + mockEditId(side, 0).slice(0, -1) + '\\d+$');
      const items = face().filter((l) => l.id !== id && !edit.test(l.id));
      items.unshift({
        id,
        kind: 'image',
        src,
        x: 0,
        y: 0,
        w: CANVAS_WIDTH,
        h: CANVAS_HEIGHT,
        angle: 0,
        opacity: 1,
        fill: '#183f79',
      });
      drafts[card][side] = items;
      stageFace = '';
      error.hidden = true;
      selected = mockValueId(side, 0);
      refresh();
    } catch {
      error.textContent = '1 MB-аас бага SVG файл сонгоно уу.';
      error.hidden = false;
    }
  };

  inspector.oninput = (e) => {
    const input = e.target as HTMLInputElement;
    const l = layer(selected);
    const key = input.dataset.prop;
    if (!l || !key) return;
    const obj = l as any;
    if (key === 'bold') obj[key] = input.checked;
    else if (['x', 'y', 'w', 'h', 'size', 'angle', 'zoom', 'panX', 'panY'].includes(key)) {
      if (input.value === '') return;
      const ranges: any = {
        x: [-CANVAS_WIDTH, CANVAS_WIDTH],
        y: [-CANVAS_HEIGHT, CANVAS_HEIGHT],
        w: [1, CANVAS_WIDTH],
        h: [1, CANVAS_HEIGHT],
        size: [8, 160],
        angle: [-180, 180],
        zoom: [1, 5],
        panX: [-1, 1],
        panY: [-1, 1],
      };
      obj[key] = mockClamp(Number(input.value), ...ranges[key]);
    } else obj[key] = input.value;
    preview();
  };

  function point(e: PointerEvent) {
    const svg = $('svg', stage) as SVGSVGElement;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : pt;
  }

  stage.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    const group = (e.target as Element).closest('[data-layer]');
    if (!group) return;
    e.preventDefault();
    e.stopPropagation();
    const id = group.getAttribute('data-layer') || '';
    const l = layer(id);
    const p = point(e);
    if (!l) return;
    const resizing = !!(e.target as Element).closest('.mock-resize');
    const cropping = !resizing && cropMode && l.kind === 'image' && l.id === mockPhotoId(side);
    drag = {
      resizing,
      w: l.w,
      h: l.h,
      id: e.pointerId,
      px: p.x,
      py: p.y,
      x: l.x,
      y: l.y,
      cropping,
      panX: l.panX || 0,
      panY: l.panY || 0,
    };
    stage.setPointerCapture(e.pointerId);
    stage.focus({ preventScroll: true });
    select(id);
  });

  stage.addEventListener('pointermove', (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    const l = layer(selected);
    const p = point(e);
    if (!l) return;
    if (drag.resizing) {
      const a = (-l.angle * Math.PI) / 180;
      const dx = p.x - drag.px;
      const dy = p.y - drag.py;
      const grow =
        1 +
        ((dx * Math.cos(a) - dy * Math.sin(a)) * drag.w +
          (dx * Math.sin(a) + dy * Math.cos(a)) * drag.h) /
          (drag.w ** 2 + drag.h ** 2);
      // Keep the proportions between 40 units and the size of the card.
      const max = Math.min(CANVAS_WIDTH / drag.w, CANVAS_HEIGHT / drag.h);
      const scale = mockClamp(grow, Math.min(max, 40 / Math.min(drag.w, drag.h)), max);
      l.w = Math.round(drag.w * scale);
      l.h = Math.round(drag.h * scale);
      preview();
      for (const k of ['w', 'h']) {
        const input = $('[data-prop="' + k + '"]', inspector);
        if (input) input.value = String((l as any)[k]);
      }
      return;
    }
    if (drag.cropping) {
      const c = mockCropBox(l);
      const a = (-l.angle * Math.PI) / 180;
      const dx = p.x - drag.px;
      const dy = p.y - drag.py;
      l.panX = c.dx ? mockClamp(drag.panX + (dx * Math.cos(a) - dy * Math.sin(a)) / c.dx, -1, 1) : 0;
      l.panY = c.dy ? mockClamp(drag.panY + (dx * Math.sin(a) + dy * Math.cos(a)) / c.dy, -1, 1) : 0;
      preview();
      for (const k of ['panX', 'panY']) {
        const input = $('[data-prop="' + k + '"]', inspector);
        if (input) input.value = String((l as any)[k]);
      }
      return;
    }
    Object.assign(
      l,
      mockPlace(l, Math.round(drag.x + p.x - drag.px), Math.round(drag.y + p.y - drag.py))
    );
    preview();
    for (const k of ['x', 'y']) {
      const input = $('[data-prop="' + k + '"]', inspector);
      if (input) input.value = String((l as any)[k]);
    }
  });

  const end = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', end);

  stage.addEventListener('keydown', (e: KeyboardEvent) => {
    const delta: any = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const l = layer(selected);
    if (!delta[e.key] || !l) return;
    e.preventDefault();
    e.stopPropagation();
    const [dx, dy] = delta[e.key];
    const n = e.shiftKey ? 10 : 1;
    Object.assign(l, mockPlace(l, l.x + dx * n, l.y + dy * n));
    preview();
    inspect();
  });

  $('.mock-reset', node).onclick = () => {
    stageFace = '';
    drafts[card][side] = mockDefault(side);
    selected = mockValueId(side, 0);
    cropMode = false;
    refresh();
  };

  $('.mock-export', node).onclick = () => {
    const blob = new Blob([mockSvg(face(), card, side)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'id-' + (card + 1) + '-' + (side ? 'back' : 'front') + '.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  $('.mock-save', node).onclick = () => {
    const saved = mockSaved();
    // Sides that were only viewed or reset are not saved.
    for (const c in drafts) {
      saved[c] = mockClone(drafts[c]);
      for (const s in saved[c]) {
        if (JSON.stringify(saved[c][s]) === JSON.stringify(mockDefault(Number(s)))) {
          delete saved[c][s];
        }
      }
    }
    let persisted = true;
    try {
      localStorage.setItem('mock-ids:' + String(person.login), JSON.stringify(saved));
    } catch {
      persisted = false;
    }
    toast(persisted ? 'Профайлд хадгаллаа.' : 'Энэ удаагийн сессэд хадгаллаа.');
    mockShowProfile(card);
  };

  refresh();
}

Object.assign(routes, { fictionalEditor: mockupEditorPage });
