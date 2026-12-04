import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lexicon = JSON.parse(readFileSync(new URL("./lexicon.json", import.meta.url), "utf8"));
const source = readFileSync(new URL("./parser.js", import.meta.url), "utf8");
const { createParser } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const cases = "прилетел дракон|dragon||fly\nогромный огненный дракон|dragon|giant fire\nпостроили готический город|city|gothic|build\nразрушенный готический город|city|ruined gothic\nразрушили город|city||collapse\nдракона|dragon\nдраконами|dragon\nдракону|dragon\nдраконов|dragon\nдракончик|dragon\nзмеем|dragon\nзмеи|dragon\nград|city\nгородами|city\nгороду|city\nгородок|city\nлеса|forest\nлесах|forest\nлесом|forest\nчащу|forest\nбором|forest\nсоздай готического города|city|gothic\nпокажи готическую архитектуру города|city|gothic||архитектуру\nПРИЛЕТЕЛ! ДРАКОН.|dragon||fly\n  огромного   дракона  |dragon|giant\nмаленьким драконом|dragon|small\nпылающая змея|dragon|fire\nледяные драконы|dragon|ice\nпризрачного дракона|dragon|shadow\nночью в лесу|forest|night\nдревнюю чащу|forest|ancient\nтуманного леса|forest|misty\nразбитого города|city|ruined\nгигантский град|city|giant\nвозвели старинный город|city|ancient|build\nвырос лес|forest||build\nрухнул древний град|city|ancient|collapse\nупали драконы|dragon||collapse\nвылетела ледяная змея|dragon|ice|fly\nприлететь огненным драконом|dragon|fire|fly\nдракон огненный огненный|dragon|fire\nгород и лес|city\nпостроили и разрушили город|city||build\nhuge fiery dragon flew|dragon|giant fire|fly\nbuilt ancient gothic city|city|ancient gothic|build\nmisty forest|forest|misty\nкосмолёт||||космолет\n|\nпожалуйста|\nогненный непонятное непонятное||fire||непонятное".split("\n").map(s=>s.split("|"));
function verify(parse) {
  for (const [phrase, entity="", props="", action="", unknown=""] of cases) {
    const expected={entity:entity||null,properties:props?props.split(" "):[],action:action||null,
      unknown:unknown?unknown.split(" "):[],fallback:!entity};
    const { style, details, ...actual }=parse(phrase);
    if (JSON.stringify(actual)!==JSON.stringify(expected)) throw new Error(phrase+": "+JSON.stringify(actual));
  }
}
const parse=createParser(lexicon);
verify(parse);
const architecture = parse("готический город с витражами и мансардной крышей");
assert.equal(architecture.entity, "city");
assert.equal(architecture.style, "gothic");
assert.ok(architecture.properties.includes("gothic"));
assert.deepEqual(architecture.details, ["arch-window:stained", "arch-roof:mansard"]);
assert.deepEqual(parse("город с окном-розой и подъёмной решёткой").details,
  ["arch-window:rose", "arch-door:portcullis"]);
assert.deepEqual(parse("витраж витражами").details, ["arch-window:stained"]);
assert.equal(parse("лес").style, null);
assert.deepEqual(parse("лес").details, []);
const {details, styles, ...legacyLexicon} = lexicon;
verify(createParser(legacyLexicon));
assert.throws(()=>parse(null),TypeError);
assert.throws(()=>createParser({...lexicon,actions:{...lexicon.actions,duplicate:["дракон"]}}));
const mutants=[p=>({...parse(p),fallback:false}),
p=>({...parse(p),properties:[]}),
p=>p===cases[0][0]?parse(p):({entity:"dragon",properties:[],action:"fly",unknown:[],fallback:false})];
for(const m of mutants) assert.throws(()=>verify(m));
console.log("ASCII Forge F2: " + cases.length + " phrases, 3 mutations rejected");
