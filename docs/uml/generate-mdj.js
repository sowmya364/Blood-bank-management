// Generates StarUML-compatible .mdj project with all eight Blood Bank diagrams.
// Run: node docs/uml/generate-mdj.js
const fs = require('fs');
const path = require('path');

let seq = 0;
const id = () => {
  seq += 1;
  const b = Buffer.alloc(16);
  b.writeUInt32BE(seq, 12);
  return b.toString('base64');
};
const R = (x) => ({ $ref: typeof x === 'string' ? x : (x && x._id) });
const FONT = 'Arial;13;0';
const BOLD = 'Arial;13;1';
const NULL = null;

const project = {
  _type: 'Project',
  _id: id(),
  name: 'LifeLine Blood Bank Management System - UML',
  documentVersion: 8,
  ownedElements: []
};

const umlModel = {
  _type: 'UMLModel',
  _id: id(),
  _parent: R(project),
  name: 'Blood Bank Management System',
  ownedElements: []
};
const erdModel = {
  _type: 'ERDDataModel',
  _id: id(),
  _parent: R(project),
  name: 'Blood Bank Database',
  ownedElements: []
};
project.ownedElements.push(umlModel, erdModel);

function addModel(o) {
  umlModel.ownedElements.push(o);
  return o;
}
function model(type, props = {}, parent = umlModel, add = true) {
  const o = { _type: type, _id: id(), _parent: R(parent), ...props };
  if (add) addModel(o);
  return o;
}
function nested(type, props, parent) {
  return model(type, props, parent, false);
}
function diagram(type, name, props = {}) {
  return addModel({ _type: type, _id: id(), _parent: R(umlModel), name, ownedViews: [], ...props });
}
function erdDiagram(name) {
  const d = { _type: 'ERDDiagram', _id: id(), _parent: R(erdModel), name, ownedViews: [] };
  erdModel.ownedElements.push(d);
  return d;
}
function view(d, v) {
  d.ownedViews.push(v);
  return v;
}

function label(parentId, text, opts = {}) {
  const o = {
    _type: 'LabelView',
    _id: id(),
    _parent: R(parentId),
    font: opts.font || FONT,
    parentStyle: opts.parentStyle !== false,
    left: opts.left == null ? 0 : opts.left,
    top: opts.top == null ? 0 : opts.top,
    height: opts.height == null ? 13 : opts.height
  };
  if (opts.width != null) o.width = opts.width;
  if (opts.visible === false) o.visible = false;
  if (text != null) o.text = text;
  if (opts.wordWrap) o.wordWrap = true;
  if (opts.horizontalAlignment != null) o.horizontalAlignment = opts.horizontalAlignment;
  return o;
}

function edgeLabel(parentId, modelId, text, opts = {}) {
  const o = {
    _type: 'EdgeLabelView',
    _id: id(),
    _parent: R(parentId),
    model: R(modelId),
    font: FONT,
    parentStyle: false,
    left: opts.left == null ? 0 : opts.left,
    top: opts.top == null ? 0 : opts.top,
    width: opts.width == null ? Math.max(13, String(text || '').length * 7) : opts.width,
    height: opts.height == null ? 13 : opts.height,
    alpha: opts.alpha == null ? Math.PI / 2 : opts.alpha,
    distance: opts.distance == null ? 15 : opts.distance,
    hostEdge: R(parentId),
    edgePosition: opts.edgePosition == null ? 1 : opts.edgePosition
  };
  if (opts.visible === false) o.visible = false;
  if (text) o.text = text;
  return o;
}

function nameCompartment(parentId, modelId, name, x, y, w, opts = {}) {
  const st = label(parentId, opts.stereotype || '', {
    visible: !!opts.stereotype, left: x, top: y, width: w, height: 13, font: FONT
  });
  const nm = label(parentId, name, {
    left: x, top: y + (opts.stereotype ? 15 : 3), width: w,
    height: opts.nameHeight || 13, font: BOLD, wordWrap: !!opts.wordWrap
  });
  const ns = label(parentId, '', { visible: false, left: x, top: y, width: w, height: 13 });
  const pr = label(parentId, '', { visible: false, left: x, top: y, height: 13, horizontalAlignment: 1 });
  return {
    _type: 'UMLNameCompartmentView',
    _id: id(),
    _parent: R(parentId),
    model: R(modelId),
    subViews: [st, nm, ns, pr],
    font: FONT,
    parentStyle: true,
    left: x,
    top: y,
    width: w,
    height: opts.height || (opts.stereotype ? 30 : 19),
    stereotypeLabel: R(st._id),
    nameLabel: R(nm._id),
    namespaceLabel: R(ns._id),
    propertyLabel: R(pr._id)
  };
}

function emptyCompartment(type, parentId, modelId) {
  return {
    _type: type,
    _id: id(),
    _parent: R(parentId),
    model: R(modelId),
    visible: false,
    font: FONT,
    parentStyle: true,
    left: 0,
    top: 0,
    width: 10,
    height: 10
  };
}

function attrText(a) {
  if (a.text) return a.text;
  const vis = a.visibility || '-';
  return `${vis}${a.name}${a.type ? ': ' + a.type : ''}${a.multiplicity ? ' ' + a.multiplicity : ''}`;
}
function opText(o) {
  if (o.text) return o.text;
  return `${o.visibility || '+'}${o.name}()`;
}

function makeAttr(owner, a) {
  const props = { name: a.name };
  if (a.type) props.type = a.type;
  if (a.multiplicity) props.multiplicity = a.multiplicity;
  if (a.isID) props.isID = true;
  const o = nested('UMLAttribute', props, owner);
  owner.attributes = owner.attributes || [];
  owner.attributes.push(o);
  return o;
}
function makeOp(owner, o) {
  const p = { name: o.name, parameters: [] };
  const op = nested('UMLOperation', p, owner);
  owner.operations = owner.operations || [];
  owner.operations.push(op);
  return op;
}
function makeLiteral(owner, name) {
  const lit = nested('UMLEnumerationLiteral', { name }, owner);
  owner.literals = owner.literals || [];
  owner.literals.push(lit);
  return lit;
}

function compartments(parentId, modelId, attrs, ops, x, y, w, opts = {}) {
  const subs = [];
  const out = {};
  if (attrs && attrs.length) {
    const subViews = attrs.map((a, i) => ({
      _type: 'UMLAttributeView',
      _id: id(),
      _parent: R(parentId),
      model: R(a._id),
      font: FONT,
      parentStyle: true,
      left: x + 5,
      top: y + 25 + i * 15,
      width: w - 10,
      height: 13,
      text: attrText(a),
      horizontalAlignment: 0
    }));
    const c = {
      _type: 'UMLAttributeCompartmentView',
      _id: id(),
      _parent: R(parentId),
      model: R(modelId),
      subViews,
      font: FONT,
      parentStyle: true,
      left: x,
      top: y + 20,
      width: w,
      height: attrs.length * 15 + 6
    };
    subs.push(c);
    out.attributeCompartment = c;
  } else {
    out.attributeCompartment = emptyCompartment('UMLAttributeCompartmentView', parentId, modelId);
    subs.push(out.attributeCompartment);
  }
  if (ops && ops.length) {
    const base = y + 25 + (attrs ? attrs.length * 15 : 0);
    const subViews = ops.map((o, i) => ({
      _type: 'UMLOperationView',
      _id: id(),
      _parent: R(parentId),
      model: R(o._id),
      font: FONT,
      parentStyle: true,
      left: x + 5,
      top: base + i * 15,
      width: w - 10,
      height: 13,
      text: opText(o),
      horizontalAlignment: 0
    }));
    const c = {
      _type: 'UMLOperationCompartmentView',
      _id: id(),
      _parent: R(parentId),
      model: R(modelId),
      subViews,
      font: FONT,
      parentStyle: true,
      left: x,
      top: base - 5,
      width: w,
      height: ops.length * 15 + 6
    };
    subs.push(c);
    out.operationCompartment = c;
  } else {
    out.operationCompartment = emptyCompartment('UMLOperationCompartmentView', parentId, modelId);
    subs.push(out.operationCompartment);
  }
  out.receptionCompartment = emptyCompartment('UMLReceptionCompartmentView', parentId, modelId);
  out.templateParameterCompartment = emptyCompartment('UMLTemplateParameterCompartmentView', parentId, modelId);
  subs.push(out.receptionCompartment, out.templateParameterCompartment);
  return { subs, out };
}

function nodeView(d, type, m, x, y, w, h, opts = {}) {
  const v = {
    _type: type,
    _id: id(),
    _parent: R(d._id),
    model: R(m._id),
    font: FONT,
    parentStyle: false,
    containerChangeable: true,
    left: x,
    top: y,
    width: w,
    height: h
  };
  const nc = nameCompartment(v._id, m._id, m.name, x + 4, y + 4, w - 8, {
    stereotype: opts.stereotype,
    nameHeight: opts.nameHeight,
    wordWrap: opts.wordWrap,
    height: opts.nameHeight ? opts.nameHeight + 20 : undefined
  });
  v.subViews = [nc];
  v.nameCompartment = R(nc._id);
  const cs = compartments(v._id, m._id, opts.attrs, opts.ops, x + 4, y + 4, w - 8);
  v.subViews.push(...cs.subs);
  v.attributeCompartment = R(cs.out.attributeCompartment._id);
  v.operationCompartment = R(cs.out.operationCompartment._id);
  v.receptionCompartment = R(cs.out.receptionCompartment._id);
  v.templateParameterCompartment = R(cs.out.templateParameterCompartment._id);
  v.suppressAttributes = !opts.attrs;
  v.suppressOperations = !opts.ops;
  if (opts.stereotype) v.stereotypeDisplay = 'decoration-label';
  if (opts.wordWrap) v.wordWrap = true;
  if (m.literals && m.literals.length) {
    const base = y + 30 + m.attributes.length * 15;
    const subViews = m.literals.map((lit, i) => ({
      _type: 'UMLEnumerationLiteralView',
      _id: id(),
      _parent: R(v._id),
      model: R(lit._id),
      font: FONT,
      parentStyle: true,
      left: x + 5,
      top: base + i * 15,
      width: w - 10,
      height: 13,
      text: lit.name,
      horizontalAlignment: 0
    }));
    const c = {
      _type: 'UMLEnumerationLiteralCompartmentView',
      _id: id(),
      _parent: R(v._id),
      model: R(m._id),
      subViews,
      font: FONT,
      parentStyle: true,
      left: x + 4,
      top: base - 5,
      width: w - 8,
      height: m.literals.length * 15 + 6
    };
    v.subViews.push(c);
    v.enumerationLiteralCompartment = R(c._id);
  }
  return view(d, v);
}

function center(v) { return { x: v.left + v.width / 2, y: v.top + v.height / 2 }; }
function rightCenter(v) { return { x: v.left + v.width, y: v.top + v.height / 2 }; }
function leftCenter(v) { return { x: v.left, y: v.top + v.height / 2 }; }
function bottomCenter(v) { return { x: v.left + v.width / 2, y: v.top + v.height }; }
function topCenter(v) { return { x: v.left + v.width / 2, y: v.top }; }
function pts(a, b) { return `${Math.round(a.x)}:${Math.round(a.y)};${Math.round(b.x)}:${Math.round(b.y)}`; }

function edgeView(d, type, rel, a, b, points, labelText, opts = {}) {
  const v = {
    _type: type,
    _id: id(),
    _parent: R(d._id),
    model: R(rel._id),
    font: FONT,
    parentStyle: false,
    head: R(opts.head || b._id),
    tail: R(opts.tail || a._id),
    points,
    showVisibility: true
  };
  const n = edgeLabel(v._id, rel._id, labelText || '', { edgePosition: 1, distance: 15, width: opts.labelWidth });
  const s = edgeLabel(v._id, rel._id, '', { edgePosition: 1, distance: 30, visible: false });
  const p = edgeLabel(v._id, rel._id, '', { edgePosition: 1, distance: 15, alpha: -Math.PI / 2, visible: false });
  if (!labelText) n.visible = false;
  v.subViews = [n, s, p];
  v.nameLabel = R(n._id);
  v.stereotypeLabel = R(s._id);
  v.propertyLabel = R(p._id);
  return view(d, v);
}

function associationEnds(rel, refA, refB, cardA, cardB, nameA, nameB) {
  rel.end1 = nested('UMLAssociationEnd', {
    reference: R(refA), ...(cardA ? { cardinality: cardA } : {}), ...(nameA ? { name: nameA } : {})
  }, rel);
  rel.end2 = nested('UMLAssociationEnd', {
    reference: R(refB), ...(cardB ? { cardinality: cardB } : {}), ...(nameB ? { name: nameB } : {})
  }, rel);
}
function association(a, b, name, cards = ['1', '0..*']) {
  const rel = model('UMLAssociation', { name });
  associationEnds(rel, a, b, cards[0], cards[1]);
  return rel;
}
function dependency(a, b, stereotype) {
  return model('UMLDependency', { source: R(a), target: R(b), ...(stereotype ? { stereotype } : {}) });
}
function include(a, b) { return model('UMLInclude', { source: R(a), target: R(b) }); }
function generalization(a, b) { return model('UMLGeneralization', { source: R(a), target: R(b) }); }

/* ---------------------------- 1. Use Case ---------------------------- */
const ucDiagram = diagram('UMLUseCaseDiagram', '01 - Use Case Diagram');
const boundary = model('UMLUseCaseSubject', { name: 'Blood Bank Management System' });
const actors = {
  Admin: model('UMLActor', { name: 'Admin' }),
  Donor: model('UMLActor', { name: 'Donor' }),
  Hospital: model('UMLActor', { name: 'Hospital' })
};
const useCases = {};
const ucNames = [
  'Secure Login', 'View Dashboard Statistics', 'Manage Donors', 'Manage Hospitals',
  'Manage Blood Inventory', 'View Blood Requests', 'Approve / Reject Request',
  'View Donation Records', 'Register', 'Update Personal Profile', 'Select Blood Group',
  'Submit Donation Availability', 'View Donation History', 'Search Blood Availability',
  'Submit Blood Request', 'Track Request Status', 'Receive Result Notification'
];
for (const n of ucNames) useCases[n] = model('UMLUseCase', { name: n });

const boundaryView = nodeView(ucDiagram, 'UMLUseCaseSubjectView', boundary, 260, 40, 640, 620, { nameHeight: 16 });
const actorViews = {};
[['Admin', 90], ['Donor', 300], ['Hospital', 510]].forEach(([n, y]) => {
  actorViews[n] = nodeView(ucDiagram, 'UMLActorView', actors[n], 40, y, 80, 90, { wordWrap: true });
});
const ucViews = {};
ucNames.forEach((n, i) => {
  const col = Math.floor(i / 6);
  const row = i % 6;
  ucViews[n] = nodeView(ucDiagram, 'UMLUseCaseView', useCases[n], 300 + col * 195, 90 + row * 88, 165, 50, { wordWrap: true });
});
const ucLinks = [
  ['Admin', 'Secure Login'], ['Admin', 'View Dashboard Statistics'], ['Admin', 'Manage Donors'],
  ['Admin', 'Manage Hospitals'], ['Admin', 'Manage Blood Inventory'], ['Admin', 'View Blood Requests'],
  ['Admin', 'Approve / Reject Request'], ['Admin', 'View Donation Records'],
  ['Donor', 'Secure Login'], ['Donor', 'Register'], ['Donor', 'Update Personal Profile'],
  ['Donor', 'Select Blood Group'], ['Donor', 'Submit Donation Availability'],
  ['Donor', 'View Donation History'],
  ['Hospital', 'Secure Login'], ['Hospital', 'Register'], ['Hospital', 'Search Blood Availability'],
  ['Hospital', 'Submit Blood Request'], ['Hospital', 'Track Request Status'],
  ['Hospital', 'Receive Result Notification']
];
for (const [actor, uc] of ucLinks) {
  const rel = association(actors[actor], useCases[uc], '', ['', '']);
  edgeView(ucDiagram, 'UMLAssociationView', rel, actorViews[actor], ucViews[uc],
    pts(rightCenter(actorViews[actor]), leftCenter(ucViews[uc])), '');
}
for (const [from, to, text] of [
  ['Approve / Reject Request', 'Manage Blood Inventory', '<<include>>'],
  ['Submit Donation Availability', 'Select Blood Group', '<<include>>'],
  ['Submit Blood Request', 'Search Blood Availability', '<<include>>']
]) {
  const rel = include(useCases[from], useCases[to]);
  edgeView(ucDiagram, 'UMLIncludeView', rel, ucViews[from], ucViews[to],
    pts(bottomCenter(ucViews[from]), topCenter(ucViews[to])), text);
}

/* ---------------------------- 2. Class ---------------------------- */
const classDiagram = diagram('UMLClassDiagram', '02 - Class Diagram');
const classModels = {};
function makeClass(name, attrs, ops = []) {
  const m = model('UMLClass', { name, attributes: [], operations: [] });
  attrs.forEach(a => makeAttr(m, a));
  ops.forEach(o => {
    const op = makeOp(m, o);
    op.text = opText(o);
  });
  classModels[name] = m;
  return m;
}
makeClass('User', [
  { name: 'id', type: 'Long' }, { name: 'email', type: 'String' },
  { name: 'passwordHash', type: 'String' }, { name: 'role', type: 'Role' },
  { name: 'enabled', type: 'boolean' }, { name: 'createdAt', type: 'LocalDateTime' }
], [{ name: 'getAuthorities' }]);
makeClass('BloodGroup', [
  { name: 'code', type: 'String' }, { name: 'name', type: 'String' }, { name: 'sortOrder', type: 'int' }
]);
makeClass('Donor', [
  { name: 'id', type: 'Long' }, { name: 'user', type: 'User' }, { name: 'fullName', type: 'String' },
  { name: 'phone', type: 'String' }, { name: 'address', type: 'String' }, { name: 'city', type: 'String' },
  { name: 'bloodGroup', type: 'BloodGroup' }, { name: 'dateOfBirth', type: 'LocalDate' },
  { name: 'available', type: 'boolean' }, { name: 'createdAt', type: 'LocalDateTime' }
]);
makeClass('Hospital', [
  { name: 'id', type: 'Long' }, { name: 'user', type: 'User' }, { name: 'name', type: 'String' },
  { name: 'licenseNumber', type: 'String' }, { name: 'address', type: 'String' }, { name: 'city', type: 'String' },
  { name: 'contactPerson', type: 'String' }, { name: 'phone', type: 'String' }, { name: 'createdAt', type: 'LocalDateTime' }
]);
makeClass('BloodInventory', [
  { name: 'id', type: 'Long' }, { name: 'bloodGroup', type: 'BloodGroup' },
  { name: 'unitsAvailable', type: 'int' }, { name: 'updatedAt', type: 'LocalDateTime' }
], [{ name: 'hasEnough' }]);
makeClass('Donation', [
  { name: 'id', type: 'Long' }, { name: 'donor', type: 'Donor' }, { name: 'bloodGroup', type: 'BloodGroup' },
  { name: 'units', type: 'int' }, { name: 'donationDate', type: 'LocalDate' },
  { name: 'status', type: 'DonationStatus' }, { name: 'notes', type: 'String' }, { name: 'createdAt', type: 'LocalDateTime' }
]);
makeClass('BloodRequest', [
  { name: 'id', type: 'Long' }, { name: 'hospital', type: 'Hospital' }, { name: 'bloodGroup', type: 'BloodGroup' },
  { name: 'units', type: 'int' }, { name: 'urgency', type: 'Urgency' }, { name: 'status', type: 'RequestStatus' },
  { name: 'requestDate', type: 'LocalDateTime' }, { name: 'approvedAt', type: 'LocalDateTime' },
  { name: 'remarks', type: 'String' }, { name: 'reviewedBy', type: 'User' }
]);
const enumModels = {};
function makeEnum(name, literals) {
  const m = model('UMLEnumeration', { name, attributes: [], operations: [], literals: [] });
  literals.forEach(l => makeLiteral(m, l));
  enumModels[name] = m;
  return m;
}
makeEnum('Role', ['ADMIN', 'DONOR', 'HOSPITAL']);
makeEnum('RequestStatus', ['PENDING', 'APPROVED', 'REJECTED', 'FULFILLED']);
makeEnum('DonationStatus', ['PENDING', 'APPROVED', 'REJECTED']);
makeEnum('Urgency', ['NORMAL', 'URGENT']);

const classViews = {};
const classLayout = [
  ['User', 40, 40], ['BloodGroup', 270, 40], ['Donor', 500, 40], ['Hospital', 730, 40],
  ['BloodInventory', 40, 300], ['Donation', 270, 300], ['BloodRequest', 500, 300],
  ['Role', 730, 300], ['RequestStatus', 730, 480], ['DonationStatus', 730, 660], ['Urgency', 730, 820]
];
for (const [n, x, y] of classLayout) {
  const m = classModels[n] || enumModels[n];
  const isEnum = !!enumModels[n];
  classViews[n] = nodeView(classDiagram, isEnum ? 'UMLEnumerationView' : 'UMLClassView', m, x, y, 195, 170, {
    stereotype: isEnum ? '«enumeration»' : undefined,
    attrs: isEnum ? [] : m.attributes,
    ops: isEnum ? [] : m.operations,
    wordWrap: true
  });
}
const classAssociations = [
  ['User', 'Donor', 'registers', '1', '0..1'],
  ['User', 'Hospital', 'registers', '1', '0..1'],
  ['User', 'BloodRequest', 'reviews', '1', '0..*'],
  ['BloodGroup', 'Donor', 'classifies', '1', '0..*'],
  ['BloodGroup', 'Donation', 'classifies', '1', '0..*'],
  ['BloodGroup', 'BloodRequest', 'classifies', '1', '0..*'],
  ['BloodGroup', 'BloodInventory', 'stocked as', '1', '1'],
  ['Donor', 'Donation', 'makes', '1', '0..*'],
  ['Hospital', 'BloodRequest', 'submits', '1', '0..*']
];
for (const [a, b, name, ca, cb] of classAssociations) {
  const rel = association(classModels[a], classModels[b], name, [ca, cb]);
  edgeView(classDiagram, 'UMLAssociationView', rel, classViews[a], classViews[b],
    pts(center(classViews[a]), center(classViews[b])), `${ca} — ${cb} ${name}`);
}
for (const [a, b, labelText] of [
  ['User', 'Role', 'uses'], ['BloodRequest', 'RequestStatus', 'has'],
  ['Donation', 'DonationStatus', 'has'], ['BloodRequest', 'Urgency', 'has']
]) {
  const rel = dependency(classModels[a], enumModels[b], 'use');
  edgeView(classDiagram, 'UMLDependencyView', rel, classViews[a], classViews[b],
    pts(center(classViews[a]), center(classViews[b])), labelText);
}

/* ---------------------------- 3. Sequence ---------------------------- */
const seqDiagram = diagram('UMLSequenceDiagram', '03 - Sequence Diagram', { showSequenceNumber: true });
const seqModels = {};
function seqClass(name) {
  if (!seqModels[name]) seqModels[name] = model('UMLClass', { name, attributes: [], operations: [] });
  return seqModels[name];
}
const lifelines = [
  ['Hospital', actors.Hospital], ['HospitalController', seqClass('HospitalController')],
  ['RequestService', seqClass('RequestService')],
  ['BloodRequestRepository', seqClass('BloodRequestRepository')],
  ['BloodInventoryRepository', seqClass('BloodInventoryRepository')],
  ['MySQL', seqClass('MySQL')], ['Admin', actors.Admin], ['AdminController', seqClass('AdminController')]
];
const lifelineViews = {};
const lifelineIds = {};
lifelines.forEach(([name, rep], i) => {
  const lm = model('UMLLifeline', { represent: R(rep), isMultiInstance: false });
  lifelineIds[name] = lm._id;
  const x = 40 + i * 190;
  const v = {
    _type: 'UMLSeqLifelineView',
    _id: id(),
    _parent: R(seqDiagram._id),
    model: R(lm._id),
    font: FONT,
    parentStyle: false,
    left: x,
    top: 40,
    width: 150,
    height: 980
  };
  const nc = nameCompartment(v._id, lm._id, name, x + 2, 44, 146, { nameHeight: 13, wordWrap: true });
  const line = {
    _type: 'UMLLinePartView',
    _id: id(),
    _parent: R(v._id),
    model: R(lm._id),
    font: FONT,
    parentStyle: false,
    left: x + 75,
    top: 85,
    width: 1,
    height: 900
  };
  v.subViews = [nc, line];
  v.nameCompartment = R(nc._id);
  v.linePart = R(line._id);
  lifelineViews[name] = view(seqDiagram, v);
  lifelineViews[name].linePartId = line._id;
});
const messages = [
  ['Hospital', 'HospitalController', 'POST /api/hospital/requests'],
  ['HospitalController', 'RequestService', 'createRequest(dto, hospitalId)'],
  ['RequestService', 'BloodInventoryRepository', 'findByBloodGroup(code)'],
  ['BloodInventoryRepository', 'MySQL', 'SELECT blood_inventory'],
  ['MySQL', 'BloodInventoryRepository', 'row'],
  ['RequestService', 'RequestService', 'validate units > 0'],
  ['RequestService', 'BloodRequestRepository', 'save(BloodRequest PENDING)'],
  ['BloodRequestRepository', 'MySQL', 'INSERT blood_requests'],
  ['MySQL', 'BloodRequestRepository', 'saved id'],
  ['BloodRequestRepository', 'RequestService', 'request'],
  ['RequestService', 'HospitalController', 'RequestResponse'],
  ['HospitalController', 'Hospital', '201 Created + status PENDING'],
  ['Admin', 'AdminController', 'POST /api/admin/requests/{id}/decision'],
  ['AdminController', 'RequestService', 'decide(id, APPROVE, reviewer)'],
  ['RequestService', 'BloodRequestRepository', 'findById(id)'],
  ['BloodRequestRepository', 'MySQL', 'SELECT blood_requests'],
  ['RequestService', 'BloodInventoryRepository', 'SELECT ... FOR UPDATE'],
  ['BloodInventoryRepository', 'MySQL', 'lock inventory row'],
  ['RequestService', 'RequestService', 'check units in transaction'],
  ['RequestService', 'BloodInventoryRepository', 'save(decremented inventory) [alt enough stock]'],
  ['BloodInventoryRepository', 'MySQL', 'UPDATE blood_inventory'],
  ['RequestService', 'BloodRequestRepository', 'save(request APPROVED)'],
  ['RequestService', 'BloodRequestRepository', 'save(request REJECTED) [else insufficient stock]'],
  ['BloodRequestRepository', 'MySQL', 'UPDATE blood_requests'],
  ['RequestService', 'AdminController', 'RequestResponse'],
  ['AdminController', 'Admin', '200 OK + final status']
];
messages.forEach(([from, to, text], i) => {
  const op = makeOp(seqModels[from] || (from === 'Hospital' ? actors.Hospital : actors.Admin), {
    name: text, text
  });
  const msg = model('UMLMessage', {
    source: R(lifelineIds[from]), target: R(lifelineIds[to]), signature: R(op._id)
  });
  const y = 130 + i * 31;
  const a = lifelineViews[from], b = lifelineViews[to];
  const ax = a.left + a.width / 2, bx = b.left + b.width / 2;
  const points = from === to
    ? `${ax}:${y};${ax + 45}:${y};${ax + 45}:${y + 22};${ax}:${y + 22}`
    : `${ax}:${y};${bx}:${y}`;
  edgeView(seqDiagram, 'UMLSeqMessageView', msg, a, b, points, text, {
    head: b.linePartId,
    tail: a.linePartId,
    labelWidth: Math.max(80, text.length * 7)
  });
});
const seqNote = view(seqDiagram, {
  _type: 'UMLNoteView',
  _id: id(),
  _parent: R(seqDiagram._id),
  font: FONT,
  parentStyle: false,
  left: 590,
  top: 660,
  width: 250,
  height: 58,
  text: 'alt enough stock / else insufficient stock\nAdmin decision is transactional.'
});

/* ---------------------------- 4. Activity ---------------------------- */
const actDiagram = diagram('UMLActivityDiagram', '04 - Activity Diagram');
const activity = model('UMLActivity', { name: 'Blood Request Activity', ownedElements: [] });
const actNodes = {};
function actNode(type, name, x, y, w = 150, h = 48) {
  const n = nested(type, { name }, activity);
  activity.ownedElements.push(n);
  const vType = type === 'UMLAction' ? 'UMLActionView' : 'UMLControlNodeView';
  const v = {
    _type: vType,
    _id: id(),
    _parent: R(actDiagram._id),
    model: R(n._id),
    font: FONT,
    parentStyle: false,
    containerChangeable: true,
    left: x,
    top: y,
    width: w,
    height: h
  };
  if (type === 'UMLAction') {
    const nc = nameCompartment(v._id, n._id, name, x + 4, y + 4, w - 8, { wordWrap: true, nameHeight: 26 });
    v.subViews = [nc];
    v.nameCompartment = R(nc._id);
  }
  actNodes[name] = view(actDiagram, v);
  return actNodes[name];
}
actNode('UMLInitialNode', 'Start', 40, 60, 20, 20);
actNode('UMLAction', 'Open homepage', 40, 120);
actNode('UMLAction', 'Login / Register', 40, 200);
actNode('UMLDecisionNode', 'Authenticated?', 40, 280, 130, 60);
actNode('UMLAction', 'Show error message', 260, 220);
actNode('UMLActivityFinalNode', 'End (failed)', 470, 220, 20, 20);
actNode('UMLDecisionNode', 'Role?', 40, 380, 110, 60);
actNode('UMLAction', 'Open donor dashboard', 260, 380);
actNode('UMLAction', 'Update profile / select blood group', 260, 460, 190, 54);
actNode('UMLAction', 'Submit donation availability', 260, 540, 190, 54);
actNode('UMLAction', 'View donation history', 260, 620);
actNode('UMLAction', 'Open hospital dashboard', 520, 380);
actNode('UMLAction', 'Search blood availability', 520, 460);
actNode('UMLAction', 'Submit blood request', 520, 540);
actNode('UMLAction', 'Track request status', 520, 620);
actNode('UMLAction', 'Open admin dashboard with statistics', 780, 380, 205, 54);
actNode('UMLAction', 'Manage donors / hospitals / inventory', 780, 460, 205, 54);
actNode('UMLAction', 'Review pending blood requests', 780, 540);
actNode('UMLDecisionNode', 'Decision?', 780, 620, 110, 60);
actNode('UMLAction', 'Check inventory for blood group', 1020, 610, 190, 54);
actNode('UMLDecisionNode', 'Enough units?', 1020, 700, 120, 60);
actNode('UMLAction', 'Decrement inventory and set APPROVED', 1250, 690, 210, 54);
actNode('UMLAction', 'Set REJECTED with reason', 1250, 770);
actNode('UMLAction', 'Set REJECTED with remarks', 780, 720, 190, 54);
actNode('UMLAction', 'Transaction committed to MySQL', 1020, 850, 210, 54);
actNode('UMLActivityFinalNode', 'End (success)', 1020, 940, 20, 20);

function flow(fromName, toName, labelText = '') {
  const a = actNodes[fromName], b = actNodes[toName];
  const sourceModel = a.model.$ref, targetModel = b.model.$ref;
  const rel = nested('UMLControlFlow', { source: R(sourceModel), target: R(targetModel) }, activity);
  activity.ownedElements.push(rel);
  const p1 = bottomCenter(a), p2 = topCenter(b);
  let points = pts(p1, p2);
  if (labelText === 'no' || labelText === 'REJECT') points = `${Math.round(rightCenter(a).x)}:${Math.round(rightCenter(a).y)};${Math.round(leftCenter(b).x)}:${Math.round(leftCenter(b).y)}`;
  edgeView(actDiagram, 'UMLControlFlowView', rel, a, b, points, labelText);
}
[
  ['Start', 'Open homepage'], ['Open homepage', 'Login / Register'], ['Login / Register', 'Authenticated?'],
  ['Authenticated?', 'Role?', 'yes'], ['Authenticated?', 'Show error message', 'no'],
  ['Show error message', 'End (failed)'],
  ['Role?', 'Open donor dashboard', 'DONOR'], ['Open donor dashboard', 'Update profile / select blood group'],
  ['Update profile / select blood group', 'Submit donation availability'],
  ['Submit donation availability', 'View donation history'],
  ['Role?', 'Open hospital dashboard', 'HOSPITAL'], ['Open hospital dashboard', 'Search blood availability'],
  ['Search blood availability', 'Submit blood request'], ['Submit blood request', 'Track request status'],
  ['Role?', 'Open admin dashboard with statistics', 'ADMIN'],
  ['Open admin dashboard with statistics', 'Manage donors / hospitals / inventory'],
  ['Manage donors / hospitals / inventory', 'Review pending blood requests'],
  ['Review pending blood requests', 'Decision?'],
  ['Decision?', 'Check inventory for blood group', 'APPROVE'],
  ['Check inventory for blood group', 'Enough units?'],
  ['Enough units?', 'Decrement inventory and set APPROVED', 'yes'],
  ['Enough units?', 'Set REJECTED with reason', 'no'],
  ['Decision?', 'Set REJECTED with remarks', 'REJECT']
].forEach(([a, b, l]) => flow(a, b, l));
[['View donation history', 'Transaction committed to MySQL'],
 ['Track request status', 'Transaction committed to MySQL'],
 ['Decrement inventory and set APPROVED', 'Transaction committed to MySQL'],
 ['Set REJECTED with reason', 'Transaction committed to MySQL'],
 ['Set REJECTED with remarks', 'Transaction committed to MySQL']].forEach(([a, b]) => flow(a, b));
flow('Transaction committed to MySQL', 'End (success)');

/* ---------------------------- 5. Statechart ---------------------------- */
const stateDiagram = diagram('UMLStatechartDiagram', '05 - Statechart Diagram');
const sm = model('UMLStateMachine', { name: 'Blood Request Status', regions: [] });
const region = nested('UMLRegion', { vertices: [], transitions: [] }, sm);
sm.regions.push(region);
function stateVertex(type, name, x, y, w = 150, h = 54) {
  const v = nested(type, name ? { name } : {}, region);
  region.vertices.push(v);
  const vType = type === 'UMLState' ? 'UMLStateView'
    : type === 'UMLFinalState' ? 'UMLFinalStateView' : 'UMLPseudostateView';
  const viewObj = {
    _type: vType,
    _id: id(),
    _parent: R(stateDiagram._id),
    model: R(v._id),
    font: FONT,
    parentStyle: false,
    containerChangeable: true,
    left: x,
    top: y,
    width: w,
    height: h
  };
  if (type === 'UMLState') {
    const nc = nameCompartment(viewObj._id, v._id, name, x + 4, y + 4, w - 8, { wordWrap: true });
    viewObj.subViews = [nc];
    viewObj.nameCompartment = R(nc._id);
  }
  return { model: v, view: view(stateDiagram, viewObj) };
}
const initial = stateVertex('UMLPseudostate', '', 60, 250, 20, 20);
initial.model.kind = 'initial';
const sPending = stateVertex('UMLState', 'PENDING', 150, 230);
const sApproved = stateVertex('UMLState', 'APPROVED', 380, 110);
const sRejected = stateVertex('UMLState', 'REJECTED', 380, 350);
const sFulfilled = stateVertex('UMLState', 'FULFILLED', 610, 110);
const final = stateVertex('UMLFinalState', '', 840, 230, 20, 20);
function transition(from, to, trigger, points) {
  const t = nested('UMLTransition', { source: R(from.model._id), target: R(to.model._id), triggers: [] }, region);
  if (trigger) {
    const e = nested('UMLEvent', { name: trigger }, t);
    t.triggers.push(e);
  }
  region.transitions.push(t);
  edgeView(stateDiagram, 'UMLTransitionView', t, from.view, to.view, points, trigger);
}
transition(initial, sPending, '', pts(center(initial.view), leftCenter(sPending.view)));
transition(sPending, sApproved, 'approve [enough stock]', pts(rightCenter(sPending.view), leftCenter(sApproved.view)));
transition(sPending, sRejected, 'reject / no stock', pts(rightCenter(sPending.view), leftCenter(sRejected.view)));
transition(sApproved, sFulfilled, 'units used', pts(rightCenter(sApproved.view), leftCenter(sFulfilled.view)));
transition(sRejected, final, 'closed', pts(rightCenter(sRejected.view), leftCenter(final.view)));
transition(sFulfilled, final, 'completed', pts(rightCenter(sFulfilled.view), topCenter(final.view)));

/* ---------------------------- 6. Component ---------------------------- */
const compDiagram = diagram('UMLComponentDiagram', '06 - Component Diagram');
const comps = {};
const compDefs = [
  ['Browser', 'HTML/CSS/JS/Bootstrap', 'component'],
  ['Spring Security Filter Chain', 'session + CSRF + BCrypt', 'component'],
  ['Controllers', 'Auth / Admin / Donor / Hospital', 'component'],
  ['Services', '@Transactional business logic', 'component'],
  ['Repositories', 'Spring Data JPA', 'component'],
  ['DTOs + Validation + ExceptionHandler', 'request/response mapping', 'component'],
  ['Entity Model', '7 JPA entities', 'component'],
  ['MySQL 8', 'bloodbank_db', 'database']
];
compDefs.forEach(([name, stereotype], i) => {
  const m = model('UMLComponent', { name, attributes: [], operations: [] });
  comps[name] = nodeView(compDiagram, 'UMLComponentView', m, 40 + (i % 4) * 270, 60 + Math.floor(i / 4) * 260, 215, 95, {
    stereotype: `«${stereotype}»`, wordWrap: true
  });
});
const compLinks = [
  ['Browser', 'Spring Security Filter Chain', 'HTTP + session cookie + XSRF token'],
  ['Spring Security Filter Chain', 'Controllers', 'authorized request'],
  ['Controllers', 'DTOs + Validation + ExceptionHandler', 'validate / map DTO'],
  ['Controllers', 'Services', 'call use case'],
  ['Services', 'Repositories', 'persist / query'],
  ['Repositories', 'Entity Model', 'ORM mapping'],
  ['Entity Model', 'MySQL 8', 'JDBC / Hibernate']
];
for (const [a, b, text] of compLinks) {
  const rel = dependency(comps[a].model.$ref, comps[b].model.$ref, '');
  edgeView(compDiagram, 'UMLDependencyView', rel, comps[a], comps[b],
    pts(center(comps[a]), center(comps[b])), text, { labelWidth: text.length * 7 });
}
const compNote = view(compDiagram, {
  _type: 'UMLNoteView', _id: id(), _parent: R(compDiagram._id), font: FONT, parentStyle: false,
  left: 40, top: 360, width: 240, height: 56, text: 'Services use BCryptPasswordEncoder via Spring Security.'
});
view(compDiagram, {
  _type: 'UMLNoteLinkView', _id: id(), _parent: R(compDiagram._id), font: FONT, parentStyle: false,
  head: R(comps['Services']._id), tail: R(compNote._id),
  points: `${280}:388;${comps['Services'].left}:${comps['Services'].top + 40}`
});

/* ---------------------------- 7. Deployment ---------------------------- */
const depDiagram = diagram('UMLDeploymentDiagram', '07 - Deployment Diagram');
const nodes = {};
const nodeDefs = [
  ['Admin PC', 'device', 40, 80],
  ['Donor Phone', 'device', 40, 250],
  ['Hospital PC', 'device', 40, 420],
  ['Vercel Container', 'container: Docker + Spring Boot 3.3.5 + JRE 17', 400, 220],
  ['Cloud MySQL / H2 fallback', 'database server', 780, 220]
];
for (const [name, stereotype, x, y] of nodeDefs) {
  const m = model('UMLNode', { name, attributes: [], operations: [] });
  nodes[name] = nodeView(depDiagram, 'UMLNodeView', m, x, y, 230, 110, {
    stereotype: `«${stereotype}»`, wordWrap: true
  });
}
const paths = [
  ['Admin PC', 'Vercel Container', 'HTTPS / CSRF session'],
  ['Donor Phone', 'Vercel Container', 'HTTPS / REST JSON'],
  ['Hospital PC', 'Vercel Container', 'HTTPS / REST JSON'],
  ['Vercel Container', 'Cloud MySQL / H2 fallback', 'JDBC / MySQL dialect']
];
for (const [a, b, text] of paths) {
  const p1 = center(nodes[a]), p2 = center(nodes[b]);
  const rel = model('UMLCommunicationPath', {
    name: text,
    end1: nested('UMLAssociationEnd', { reference: R(nodes[a].model.$ref) }, null),
    end2: nested('UMLAssociationEnd', { reference: R(nodes[b].model.$ref) }, null)
  });
  rel.end1._parent = R(rel._id);
  rel.end2._parent = R(rel._id);
  edgeView(depDiagram, 'UMLCommunicationPathView', rel, nodes[a], nodes[b], pts(p1, p2), text,
    { labelWidth: text.length * 7 });
}

/* ---------------------------- 8. ER Diagram ---------------------------- */
const erd = erdDiagram('08 - ER Diagram');
const erEntities = {};
const tableDefs = [
  ['blood_groups', [['code', 'CHAR', 3, true], ['name', 'VARCHAR', 20], ['sort_order', 'INT', 0]]],
  ['users', [['id', 'BIGINT', 0, true], ['email', 'VARCHAR', 120], ['password_hash', 'VARCHAR', 255], ['role', 'ENUM', 20], ['enabled', 'BOOLEAN', 0], ['created_at', 'DATETIME', 0]]],
  ['donors', [['id', 'BIGINT', 0, true], ['user_id', 'BIGINT', 0], ['full_name', 'VARCHAR', 120], ['phone', 'VARCHAR', 20], ['address', 'VARCHAR', 255], ['city', 'VARCHAR', 80], ['blood_group', 'CHAR', 3], ['date_of_birth', 'DATE', 0], ['is_available', 'BOOLEAN', 0], ['created_at', 'DATETIME', 0]]],
  ['hospitals', [['id', 'BIGINT', 0, true], ['user_id', 'BIGINT', 0], ['name', 'VARCHAR', 150], ['license_number', 'VARCHAR', 50], ['address', 'VARCHAR', 255], ['city', 'VARCHAR', 80], ['contact_person', 'VARCHAR', 120], ['phone', 'VARCHAR', 20], ['created_at', 'DATETIME', 0]]],
  ['blood_inventory', [['id', 'BIGINT', 0, true], ['blood_group', 'CHAR', 3], ['units_available', 'INT', 0], ['updated_at', 'DATETIME', 0]]],
  ['donations', [['id', 'BIGINT', 0, true], ['donor_id', 'BIGINT', 0], ['blood_group', 'CHAR', 3], ['units', 'INT', 0], ['donation_date', 'DATE', 0], ['status', 'ENUM', 20], ['notes', 'VARCHAR', 255], ['created_at', 'DATETIME', 0]]],
  ['blood_requests', [['id', 'BIGINT', 0, true], ['hospital_id', 'BIGINT', 0], ['blood_group', 'CHAR', 3], ['units', 'INT', 0], ['urgency', 'ENUM', 10], ['status', 'ENUM', 20], ['request_date', 'DATETIME', 0], ['approved_at', 'DATETIME', 0], ['remarks', 'VARCHAR', 255], ['reviewed_by', 'BIGINT', 0]]]
];
function erdEntity(name, cols) {
  const e = { _type: 'ERDEntity', _id: id(), _parent: R(erdModel), name, columns: [] };
  cols.forEach(([cn, type, len, pk]) => {
    e.columns.push({ _type: 'ERDColumn', _id: id(), _parent: R(e._id), name: cn, type, length: len, ...(pk ? { primaryKey: true } : {}) });
  });
  erdModel.ownedElements.push(e);
  return e;
}
tableDefs.forEach(([n, cols]) => { erEntities[n] = erdEntity(n, cols); });
const erLayout = [
  ['blood_groups', 40, 40], ['users', 340, 40], ['donors', 640, 40],
  ['hospitals', 340, 330], ['blood_inventory', 640, 330], ['donations', 40, 330], ['blood_requests', 40, 640]
];
const erViews = {};
for (const [name, x, y] of erLayout) {
  const e = erEntities[name];
  const w = 235;
  const nameLabel = { _type: 'LabelView', _id: id(), _parent: R(NULL), font: BOLD, parentStyle: true, left: x + 5, top: y + 5, width: w - 10, height: 13, text: name };
  const v = {
    _type: 'ERDEntityView', _id: id(), _parent: R(erd._id), model: R(e._id),
    font: FONT, parentStyle: false, left: x, top: y, width: w, height: 30 + e.columns.length * 15
  };
  nameLabel._parent = R(v._id);
  const colViews = e.columns.map((c, i) => ({
    _type: 'ERDColumnView', _id: id(), _parent: R(NULL), model: R(c._id),
    font: FONT, parentStyle: true, left: x + 5, top: y + 28 + i * 15, width: w - 10, height: 13
  }));
  const comp = {
    _type: 'ERDColumnCompartmentView', _id: id(), _parent: R(v._id), model: R(e._id),
    subViews: colViews, font: FONT, parentStyle: true, left: x + 5, top: y + 24, width: w - 10,
    height: e.columns.length * 15 + 4
  };
  colViews.forEach(cv => { cv._parent = R(comp._id); });
  v.subViews = [nameLabel, comp];
  v.nameLabel = R(nameLabel._id);
  v.columnCompartment = R(comp._id);
  erViews[name] = view(erd, v);
}
const erLinks = [
  ['users', 'donors', '1', '0..1'], ['blood_groups', 'donors', '1', '0..*'],
  ['users', 'hospitals', '1', '0..1'], ['blood_groups', 'blood_inventory', '1', '1'],
  ['donors', 'donations', '1', '0..*'], ['blood_groups', 'donations', '1', '0..*'],
  ['hospitals', 'blood_requests', '1', '0..*'], ['blood_groups', 'blood_requests', '1', '0..*'],
  ['users', 'blood_requests', '1', '0..*']
];
for (const [a, b, ca, cb] of erLinks) {
  const rel = {
    _type: 'ERDRelationship', _id: id(), _parent: R(erdModel),
    end1: { _type: 'ERDRelationshipEnd', _id: id(), _parent: R(NULL), reference: R(erEntities[a]._id), cardinality: ca },
    end2: { _type: 'ERDRelationshipEnd', _id: id(), _parent: R(NULL), reference: R(erEntities[b]._id), cardinality: cb }
  };
  rel.end1._parent = R(rel._id);
  rel.end2._parent = R(rel._id);
  erdModel.ownedElements.push(rel);
  const av = erViews[a], bv = erViews[b];
  const v = {
    _type: 'ERDRelationshipView', _id: id(), _parent: R(erd._id), model: R(rel._id),
    font: FONT, parentStyle: false, head: R(bv._id), tail: R(av._id),
    points: pts(center(av), center(bv)), lineStyle: 2
  };
  const n = edgeLabel(v._id, rel._id, '', { visible: false });
  const t = edgeLabel(v._id, rel._id, ca, { edgePosition: 2, alpha: Math.PI / 6, distance: 30 });
  const h = edgeLabel(v._id, rel._id, cb, { edgePosition: 2, alpha: -Math.PI / 6, distance: 30 });
  v.subViews = [n, t, h];
  v.nameLabel = R(n._id);
  v.tailNameLabel = R(t._id);
  v.headNameLabel = R(h._id);
  view(erd, v);
}

/* ---------------------------- validation ---------------------------- */
function walk(o, fn) {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(x => walk(x, fn)); return; }
  fn(o);
  Object.values(o).forEach(v => walk(v, fn));
}
const ids = new Map();
const refs = [];
walk(project, o => {
  if (o._id) ids.set(o._id, (ids.get(o._id) || 0) + 1);
  Object.entries(o).forEach(([k, v]) => {
    if (k === '$ref') refs.push(v);
    if (k === '_parent' && v && v.$ref === NULL) refs.push('NULL_PARENT');
  });
});
const duplicates = [...ids.entries()].filter(([, n]) => n > 1).map(([k]) => k);
const missing = [...new Set(refs.filter(r => r === 'NULL_PARENT' || !ids.has(r)))];
if (duplicates.length) throw new Error('Duplicate IDs: ' + duplicates.join(', '));
if (missing.length) throw new Error('Missing refs: ' + missing.join(', '));

const diagrams = [];
walk(project, o => { if (o.ownedViews && o.name) diagrams.push(o.name); });
if (diagrams.length !== 8) throw new Error('Expected 8 diagrams, found ' + diagrams.length);

const out = path.join(__dirname, 'BloodBank-UML-Diagrams.mdj');
fs.writeFileSync(out, JSON.stringify(project, null, 2) + '\n', 'utf8');
console.log('WROTE', out);
console.log('DIAGRAMS', diagrams.join(' | '));
console.log('IDS', ids.size, 'REFS', refs.length);
