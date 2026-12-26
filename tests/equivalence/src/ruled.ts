/**
 * THE ORIGINAL ENGINE, AS RULED: the second implementation of every rule change the engine change
 * queue ruled (`docs/ENGINE_CHANGE_QUEUE.md`; the method ruled by Shantanu on 30 September 2026).
 *
 * The equivalence corpus proves the port against `tools/legacy/v2_engine.js`, action for action. A
 * deliberate rule change breaks that agreement by design, and the tempting repair, a snapshot of the
 * port taken after the change, is a test that compares the port with itself and cannot fail. So each
 * ruled change is made TWICE, independently: once in `packages/engine`, and once here, as an edit to
 * the original's source that the rig applies in memory (the original file is never touched, as
 * CLAUDE.md requires). The corpus then compares the port with the original AS RULED, and two
 * implementations written apart that agree over the corpus are evidence; one agreeing with itself is
 * none.
 *
 * Each edit must match the original EXACTLY ONCE, applied in order, or the rig refuses: an edit that
 * no longer matches would leave the oracle silently the original, and every ruled change would then
 * show as a port defect, or worse, a missing one would pass.
 *
 * Q7 has NO entry here, on purpose: it moves numbers into content without changing play or any
 * table the original publishes, so the port must still agree with the original as it is. Q3 has one
 * although it changes no play either, because it adds a row to `TROPISM`, a table the original
 * publishes and the rig pins byte for byte.
 */
export interface RuledChange {
  /** The queue's number for it, `Q1` to `Q50`. */
  readonly queue: string;
  /** What the edit does, in words, for a report that names it. */
  readonly name: string;
  readonly find: string;
  readonly replace: string;
}

export const RULED: readonly RuledChange[] = [
  {
    // Kartik, 5 September 2026: generalist on purpose, declared rather than a lookup miss. It changes
    // no play: both engines already treat "any" exactly as a missing entry (v2_engine.js rollOrgan,
    // `if(list==="any" || !list)`; construct.ts the same).
    queue: 'Q3',
    name: "Pathogen X's tropism declared as any",
    find: '"Tuberculosis (reactivated)":["lungs"],"Pneumococcal pneumonia":["lungs"],\n};',
    replace:
      '"Tuberculosis (reactivated)":["lungs"],"Pneumococcal pneumonia":["lungs"],\n"Pathogen X":"any",\n};',
  },
  {
    // Shantanu, 6 September 2026: set from a config flag, copied into the view, read nowhere, in
    // either engine. Removed from the game's state and its view.
    queue: 'Q10',
    name: 'the inert science field removed from the state',
    find: 'log:[], won:false, lost:null, science:cfg.science!==false,',
    replace: 'log:[], won:false, lost:null,',
  },
  {
    queue: 'Q10',
    name: 'the inert science field removed from the view',
    find: 'won:g.won, lost:g.lost, science:g.science };',
    replace: 'won:g.won, lost:g.lost };',
  },
  // Q2 (Kartik, 5 September 2026; FINDINGS #29): the Helper T-Cell's free-action slot removed. Nothing
  // ever granted one, and every one of the Helper's effects was enumerated and none reads it
  // (ENGINE_CHANGE_QUEUE.md, Q2). Eight places in the original, as in the port.
  {
    queue: 'Q2',
    name: 'the free-action slot removed from the new game',
    find: '    free:{},               // free actions granted by the Helper T-Cell this turn\n',
    replace: '',
  },
  {
    queue: 'Q2',
    name: 'spend takes no free action, and hasFree is gone',
    find: 'function spend(g,ck){ if(ck && g.free && g.free[ck]>0){ g.free[ck]--; return; } spendAP(g, g._actingPid, 1); }\nfunction hasFree(g,ck){ return !!(g.free && g.free[ck]>0); }',
    replace: 'function spend(g,ck){ spendAP(g, g._actingPid, 1); }',
  },
  {
    queue: 'Q2',
    name: 'canAct asks about Action Points alone',
    find: 'function canAct(g,ck){ return apNow(g)>0 || hasFree(g,ck); }',
    replace: 'function canAct(g,ck){ return apNow(g)>0; }',
  },
  {
    queue: 'Q2',
    name: 'the undo snapshot holds no free actions',
    find: 'presentations:g.presentations, free:clone(g.free||{})',
    replace: 'presentations:g.presentations',
  },
  {
    queue: 'Q2',
    name: 'undo restores no free actions',
    find: ' g.presentations=u.presentations; g.free=u.free;',
    replace: ' g.presentations=u.presentations;',
  },
  {
    queue: 'Q2',
    name: 'the no-points gate asks about Action Points alone',
    find: 'if(apNow(g)<=0 && !freeNow && !resFree && !hasFree(g,ck)) return err("No Action Points.");',
    replace: 'if(apNow(g)<=0 && !freeNow && !resFree) return err("No Action Points.");',
  },
  {
    queue: 'Q2',
    name: 'the turn resets no free actions',
    find: 'g.cells.helper.usedThisTurn=false; g.free={}; g.wormsThisTurn=0;',
    replace: 'g.cells.helper.usedThisTurn=false; g.wormsThisTurn=0;',
  },
  {
    queue: 'Q2',
    name: 'the view carries no free actions',
    find: '    free:clone(g.free||{}), flags:clone(g.flags),',
    replace: '    flags:clone(g.flags),',
  },
  // Q5 (FINDINGS #56): the invader id counter into the game's state. The original kept it in its
  // module and reset it in newGame; each of its twelve uses now takes the game. Order matters where
  // one find is a prefix of another: the longer ones go first.
  {
    queue: 'Q5',
    name: 'the id counter is the game’s',
    find: 'let _uid=0; const uid=()=>"i"+(++_uid);',
    replace: 'const uid=(g)=>"i"+(++g.idCounter);',
  },
  {
    queue: 'Q5',
    name: 'newGame no longer resets a module counter',
    find: 'function newGame(cfg){\n  _uid=0;\n',
    replace: 'function newGame(cfg){\n',
  },
  {
    queue: 'Q5',
    name: 'a new game starts its counter at 0',
    find: 'log:[], won:false, lost:null,',
    replace: 'log:[], won:false, lost:null, idCounter:0,',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the liver-stage malaria',
    find: 'g.invaders.push({id:uid(),type:"malaria",stage:"liver",',
    replace: 'g.invaders.push({id:uid(g),type:"malaria",stage:"liver",',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the lung bacteria on its branch',
    find: 'g.invaders.push({id:uid(),type:"bacteria",zone:"branch",organ:"lungs",lane:"nose",step:branchLen("lungs"),',
    replace:
      'g.invaders.push({id:uid(g),type:"bacteria",zone:"branch",organ:"lungs",lane:"nose",step:branchLen("lungs"),',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the hidden route',
    find: 'g.invaders.push({id:uid(),type:"hidden",',
    replace: 'g.invaders.push({id:uid(g),type:"hidden",',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the lung bacteria at step 1',
    find: 'g.invaders.push({id:uid(),type:"bacteria",zone:"branch",organ:"lungs",lane:"nose",step:1,',
    replace:
      'g.invaders.push({id:uid(g),type:"bacteria",zone:"branch",organ:"lungs",lane:"nose",step:1,',
  },
  {
    queue: 'Q5',
    name: 'uid(g): makeInvader',
    find: 'const iv={id:uid(),type:c.type,',
    replace: 'const iv={id:uid(g),type:c.type,',
  },
  {
    queue: 'Q5',
    name: 'uid(g): a tripled copy',
    find: 'if(triple && room()){ born.push({...clone(iv),id:uid()});',
    replace: 'if(triple && room()){ born.push({...clone(iv),id:uid(g)});',
  },
  {
    queue: 'Q5',
    name: 'uid(g): a hit copy',
    find: 'if(hit){ born.push({...clone(iv),id:uid()});',
    replace: 'if(hit){ born.push({...clone(iv),id:uid(g)});',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the guaranteed copy',
    find: 'born.push({...clone(iv),id:uid()});',
    replace: 'born.push({...clone(iv),id:uid(g)});',
  },
  {
    queue: 'Q5',
    name: 'uid(g): a burst copy',
    find: 'const copy={...clone(iv), id:uid(),',
    replace: 'const copy={...clone(iv), id:uid(g),',
  },
  {
    queue: 'Q5',
    name: 'uid(g): a released toxin',
    find: 'g.invaders.push({id:uid(),type:"toxin",',
    replace: 'g.invaders.push({id:uid(g),type:"toxin",',
  },
  {
    queue: 'Q5',
    name: 'uid(g): the blood-stage malaria',
    find: 'g.invaders.push({id:uid(),type:"malaria",stage:"blood",',
    replace: 'g.invaders.push({id:uid(g),type:"malaria",stage:"blood",',
  },
  {
    queue: 'Q5',
    name: 'uid(g): a lymphatic seed',
    find: 'seeded.push({...clone(iv),id:uid(),',
    replace: 'seeded.push({...clone(iv),id:uid(g),',
  },
  {
    // Kartik, 5 September 2026 (FINDINGS #55): antivenom is passive immunity, so a kill by it grants
    // no memory. The original granted memory for any kill on Training, and its own antivenom log
    // line said the body learns nothing.
    queue: 'Q4',
    name: 'an antivenom kill grants no memory',
    find: 'if(g.difficulty==="training" && g.memory && !g.memory[iv.disease] && !g.invaders.some(x=>x.disease===iv.disease)){',
    replace:
      'if(g.difficulty==="training" && by!=="antivenom" && g.memory && !g.memory[iv.disease] && !g.invaders.some(x=>x.disease===iv.disease)){',
  },
  {
    // Shantanu, 5 September 2026, at the S25 pass (FINDINGS #57): the granule burn is where the fight
    // is. The original keyed it to the target being anywhere on a branch.
    queue: 'Q9',
    name: 'degranulate burns the organ only at branch step 0',
    find: 'if(iv.zone==="branch" && g.organs[iv.organ]){',
    replace: 'if(iv.zone==="branch" && iv.step===0 && g.organs[iv.organ]){',
  },
  // Q1 (Kartik, 5 September 2026, option (a); FINDINGS #4): antibodies may attempt a trypanosome, so
  // the antigenic-variation roll the original carried, unreachable, can fire. Its only `variant` card
  // is Sleeping sickness, a parasite, which both of the original's antibody checks turned away.
  {
    queue: 'Q1',
    name: 'canNeutralise accepts a variant parasite',
    find: 'const kind = iv.type==="virus"||iv.type==="toxin"||(iv.type==="malaria"&&(iv.stage==="blood"||iv.stage==="sporozoite"));',
    replace:
      'const kind = iv.type==="virus"||iv.type==="toxin"||(iv.type==="malaria"&&(iv.stage==="blood"||iv.stage==="sporozoite"))||(iv.type==="parasite"&&!!iv.variant);',
  },
  {
    queue: 'Q1',
    name: 'neutralise accepts a variant parasite',
    find: 'const ok2 = iv.type==="virus" || iv.type==="toxin" || (iv.type==="malaria"&&(iv.stage==="blood"||iv.stage==="sporozoite"));',
    replace:
      'const ok2 = iv.type==="virus" || iv.type==="toxin" || (iv.type==="malaria"&&(iv.stage==="blood"||iv.stage==="sporozoite")) || (iv.type==="parasite"&&!!iv.variant);',
  },
  // Q6 (Kartik, 5 September 2026; FINDINGS #5): a resident's Recall, a new action, returning it to its
  // organ box in one move for one Action Point, undoable like a move. Written into the original as
  // its own case, in its own style, beside the resident's other two.
  {
    queue: 'Q6',
    name: 'resrecall is undoable, like resmove',
    find: '"nkkill","resmove","resengulf"]);',
    replace: '"nkkill","resmove","resrecall","resengulf"]);',
  },
  {
    queue: 'Q6',
    name: 'resrecall: a resident back to its organ box',
    find: '    case "resengulf": {  // the resident engulfs one germ where it stands — FREE, once per turn\n',
    replace:
      '    case "resrecall": {  // a resident returns to its organ box in one move (queue Q6)\n      if(!g.flags.residentMove) return err("Residents cannot move.");\n      const r=g.residents[a.organ]; if(!r) return err("No such organ.");\n      if(r.infectedBy) return err("This resident has a parasite living inside it, so it cannot move until you kill the parasite.");\n      if(r.step===0) return err("The resident is already in its organ.");\n      r.step=0; spend(g,"res_"+a.organ);\n      pushLog(g,`The <b>${RESIDENT_NAME[a.organ]||"resident macrophage"}</b> returned to the ${ORGANS[a.organ].name}.`); return ok(); }\n    case "resengulf": {  // the resident engulfs one germ where it stands — FREE, once per turn\n',
  },
  // Q11 (Shantanu, 30 September 2026, on FINDINGS #55's second question: "do whatever is
  // scientifically accurate"): a venom is never remembered. No vaccine against one, and no memory
  // response to one, whatever memory an older game carries.
  {
    queue: 'Q11',
    name: 'vaccinate refuses a venom',
    find: 'if(!g.seen[dz]) return err("You cannot vaccinate against something your body has never seen.");',
    replace:
      'if(!g.seen[dz]) return err("You cannot vaccinate against something your body has never seen.");\n      if((DECK_MASTER.find(x=>x.dz===dz)||{}).type==="venom") return err("There is no vaccine against venom: it acts in minutes, and even a remembered response takes days. Only antivenom works.");',
  },
  {
    queue: 'Q11',
    name: 'no memory response to a venom',
    find: 'if(memoryHit(g,c.dz)){',
    replace: 'if(memoryHit(g,c.dz) && c.type!=="venom"){',
  },
  // Q12, RULED AFTER THE QUEUE RAN, AND IT CHANGES NO PLAY. Shantanu, 1 October 2026
  // (docs/LOOK_PLAN.md §1, ruling 5: "Training is renamed Easy"), and "Now" on 2 October: the word
  // changes on the screens, in the printed texts and in the engine's own messages. The engine says
  // this difficulty's name to a player in exactly one message, the refusal of a vaccine on that
  // difficulty. The difficulty's KEY stays `training`, in both engines. docs/DEVIATIONS.md #12.
  {
    queue: 'Q12',
    name: 'the gentlest difficulty is called Easy in the one message that names it',
    find: 'return err("On Training, immunity comes from SURVIVING an infection',
    replace: 'return err("On Easy, immunity comes from SURVIVING an infection',
  },
  // Q14, AND IT CHANGES NO PLAY. Shantanu, 2 October 2026, asked whether "tag" and "coat" are
  // different things for different pathogens: "If it is the same then I guess coat is better." It is
  // the same. It is one action in both engines, on a bacterium, a worm or a parasite, and one thing
  // an antibody does, opsonisation; the printed rulebook names the action Coat. The engine said
  // "tagged" in three sentences and coat in six. The three, as in the port. docs/DEVIATIONS.md
  // #14.
  {
    queue: 'Q14',
    name: 'the refusal of a coat on nothing that can be coated says uncoated',
    find: 'return err("Pick an untagged bacterium, worm or parasite.");',
    replace: 'return err("Pick an uncoated bacterium, worm or parasite.");',
  },
  {
    queue: 'Q14',
    name: 'an antibody on a bacterium or a parasite is logged as having coated it',
    find: ': `Antibody <b>tagged</b> ${iv.disease}.`, "good"); return ok(); }',
    replace: ': `Antibody <b>coated</b> ${iv.disease}.`, "good"); return ok(); }',
  },
  {
    queue: 'Q14',
    name: 'a resident with nothing to engulf is told of a coated bacterium',
    find: 'move it onto a virus or a tagged bacterium first.");',
    replace: 'move it onto a virus or a coated bacterium first.");',
  },
  // Q15, A CHANGE TO THE DECK. Shantanu, 2 October 2026, on FINDINGS #23: "this must be corrected
  // asap, it should be a bacterium thay releases toxins", and of the proposal that followed,
  // "Agree with everything". Diphtheria was a toxin card, and the record of its toxin had nothing that
  // released it. It is a bacterium that releases Diphtheria toxin, as Tetanus, Cholera and Gas
  // gangrene release theirs. Anthrax is the same case and goes with it: a bacterium, as fast as it
  // was (the original's own note says it was left off the fast list only because a toxin already
  // moved at 2), which releases Anthrax toxin. No line of the engine's rules changes: these are its
  // tables. docs/DEVIATIONS.md #15.
  {
    queue: 'Q15',
    name: 'the Diphtheria card is a bacterium',
    find: '{dz:"Diphtheria",type:"toxin",lane:"nose"},',
    replace: '{dz:"Diphtheria",type:"bacteria",lane:"nose"},',
  },
  {
    queue: 'Q15',
    name: 'the Anthrax card is a bacterium',
    find: '{dz:"Anthrax",type:"toxin",lane:"wound"},',
    replace: '{dz:"Anthrax",type:"bacteria",lane:"wound"},',
  },
  {
    queue: 'Q15',
    name: 'the Diphtheria bacterium heads for the lungs; its toxin, as before, for the heart',
    find: '"Diphtheria":["heart"],"Mucormycosis"',
    replace: '"Diphtheria":["lungs"],"Mucormycosis"',
  },
  {
    queue: 'Q15',
    name: 'Anthrax toxin heads for the heart or the liver',
    find: '"Diphtheria toxin":["heart"],',
    replace: '"Diphtheria toxin":["heart"],"Anthrax toxin":["heart","liver"],',
  },
  {
    queue: 'Q15',
    name: 'both bacteria are met by antibodies of the extracellular bacteria',
    find: '"Diphtheria":"TOX","Anthrax":"TOX","Botulism":"TOX"',
    replace: '"Diphtheria":"EXB","Anthrax":"EXB","Botulism":"TOX"',
  },
  {
    queue: 'Q15',
    name: 'Anthrax toxin is met by antitoxin',
    find: '"Clostridial toxin":"TOX","Diphtheria toxin":"TOX",',
    replace: '"Clostridial toxin":"TOX","Diphtheria toxin":"TOX","Anthrax toxin":"TOX",',
  },
  {
    queue: 'Q15',
    name: 'Anthrax keeps the speed it had as a toxin',
    find: '  // Anthrax is a toxin and is already speed 2.',
    replace:
      '  "Anthrax":2,         // it was a toxin, which moves at 2; as a bacterium it keeps that speed',
  },
  {
    queue: 'Q15',
    name: 'Diphtheria and Anthrax release their toxins',
    find: '"Gas gangrene":"Clostridial toxin" };',
    replace:
      '"Gas gangrene":"Clostridial toxin", "Diphtheria":"Diphtheria toxin", "Anthrax":"Anthrax toxin" };',
  },
  // Q16, AND IT CHANGES NO PLAY. The kind the screens called "Hidden Virus" holds two protozoa, and
  // is named Hidden Pathogen by ruling (2 October 2026, docs/LOOK_PLAN.md §22). The Killer T-Cell's
  // refusal for want of a target said "hidden virus", and its target may be one of those protozoa.
  // docs/DEVIATIONS.md #16.
  {
    queue: 'Q16',
    name: 'the Killer T-Cell with nothing in range is told of a hidden pathogen',
    find: 'return err("No hidden virus in range.");',
    replace: 'return err("No hidden pathogen in range.");',
  },
  // Q17, THE NET HOLDS WHAT IS OUTSIDE CELLS. Shantanu, 6 December 2026, on FINDINGS #136: "yes do
  // it now", having been asked whether malaria in the blood counts as inside a cell (recommended
  // yes). A NET is the neutrophil's DNA thrown out into the tissue: it traps microbes outside cells.
  // The original caught a hidden pathogen, one inside a macrophage, and malaria in the liver or the
  // blood. Malaria is a protozoan, which the NET's own refusal already says is too big for it.
  // docs/DEVIATIONS.md #17.
  {
    queue: 'Q17',
    name: 'a NET does not catch a hidden pathogen, one inside a macrophage, or malaria',
    find: 'iv=>!NOT_ALIVE.has(iv.type) && iv.type!=="worm" && iv.type!=="parasite");',
    replace:
      'iv=>!NOT_ALIVE.has(iv.type) && iv.type!=="worm" && iv.type!=="parasite" && iv.type!=="malaria" && iv.type!=="hidden" && !iv.inMac);',
  },
  {
    queue: 'Q17',
    name: 'the NET with nothing to catch says it holds microbes outside your cells',
    find: '— a NET holds living microbes, but toxins',
    replace: '— a NET holds living microbes outside your cells, but toxins',
  },
  // Q18, TRANSFUSION MALARIA HAS NO LIVER STAGE. Ruled 26 November and 4 December 2026, and to be
  // done now on 6 December (docs/LOOK_PLAN.md §41, TODO row 19): parasites in transfused blood are
  // already inside red cells, so it never hides in the liver and never relapses. The card arrives in
  // the blood stage and heads where blood-stage malaria does, the spleen or the brain, as the
  // original's own 'Malaria (blood)' row says. docs/DEVIATIONS.md #18.
  {
    queue: 'Q18',
    name: 'the transfusion malaria card arrives in the blood stage',
    find: '{dz:"Transfusion malaria",type:"malaria",lane:"blood"},',
    replace: '{dz:"Transfusion malaria",type:"malaria",lane:"blood",bloodStage:true},',
  },
  {
    queue: 'Q18',
    name: 'transfusion malaria heads for the spleen or the brain, as blood-stage malaria does',
    find: '"Transfusion malaria":["liver"],',
    replace: '"Transfusion malaria":["spleen","brain"],',
  },
  {
    queue: 'Q18',
    name: 'a malaria card marked bloodStage starts in the blood stage',
    find: 'stage:(c.type==="malaria"?"sporozoite":null),',
    replace: 'stage:(c.type==="malaria"?(c.bloodStage?"blood":"sporozoite"):null),',
  },
  // Q13, FOR THE GUIDED GAME, AND IT CHANGES NO GAME THAT IS NOT HANDED IT. Shantanu, 2 October 2026
  // (docs/LOOK_PLAN.md §18 and §19): the guided game scripts everything, so a game may be handed its
  // first turns, the diseases that arrive on each, by name. On a written turn the draw places exactly
  // those: no die for how many, none for a disease met before, the deck untouched, the worm cap
  // swapping nothing. The draw that places the last of them removes the field, and the game is an
  // ordinary one from there. Five places in the original, as in the port. docs/DEVIATIONS.md #13.
  {
    queue: 'Q13',
    name: 'a new game may be handed its first turns, written, and refuses a name no card carries',
    find: '  pushLog(g,`Game start · ',
    replace:
      "  if(cfg.written){ g.written=cfg.written.map(turn=>turn.map(dz=>{ if(!DECK_MASTER.some(c=>c.dz===dz)) throw new Error('newGame: no card is named \"'+dz+'\"'); return dz; })); }\n  pushLog(g,`Game start · ",
  },
  // Q19, FOR SCENARIOS, AND IT CHANGES NO GAME THAT IS NOT HANDED IT (docs/LOOK_PLAN.md §52, the
  // second foundation): a new game may be handed what is already in the body, placed as the draw
  // places it. One place in the original, as in the port, after Q13's. docs/DEVIATIONS.md #19.
  {
    queue: 'Q19',
    name: 'a new game may be handed what is already in the body, and refuses what cannot stand there',
    find: "throw new Error('newGame: no card is named \"'+dz+'\"'); return dz; })); }\n",
    replace:
      "throw new Error('newGame: no card is named \"'+dz+'\"'); return dz; })); }\n  if(cfg.placed){ for(const p of cfg.placed){ const c=DECK_MASTER.find(x=>x.dz===p.dz); if(!c||c.novel) throw new Error('newGame: no card can be placed as \"'+p.dz+'\"'); const iv=makeInvader(g,c); if(p.step!==undefined){ if(c.type===\"worm\"||!Number.isInteger(p.step)||p.step<1||p.step>ROUTES[c.lane].len) throw new Error('newGame: \"'+p.dz+'\" cannot stand at step '+String(p.step)); iv.step=p.step; } g.invaders.push(iv); g.everInfected=true; g.seen[c.dz]=true; } }\n",
  },
  // Q20, FOR MODES THAT PLAY SOME PACKS AND NOT OTHERS, AND IT CHANGES NO GAME THAT IS NOT HANDED IT
  // (docs/LOOK_PLAN.md §53): a new game may be handed the diseases and organs it is made of. Two
  // places in the original, as in the port. docs/DEVIATIONS.md #20.
  {
    queue: 'Q20',
    name: 'a new game may be handed the organs it is made of, and refuses a pool that leaves nothing',
    find: '  const organList = organsFor(diff);\n',
    replace:
      "  const pool=cfg.pool;\n  const organList = pool?organsFor(diff).filter(o=>pool.organs.includes(o)):organsFor(diff);\n  if(pool && (!organList.length || !DECK_MASTER.some(c=>!c.novel&&pool.diseases.includes(c.dz)))) throw new Error('newGame: the pool leaves no organ or nothing to deal');\n",
  },
  {
    queue: 'Q20',
    name: 'a new game deals only the diseases it is made of',
    find: 'deck:shuffle(DECK_MASTER.filter(c=>!c.novel).map(c=>({...c}))),',
    replace:
      'deck:shuffle(DECK_MASTER.filter(c=>!c.novel&&(!pool||pool.diseases.includes(c.dz))).map(c=>({...c}))),',
  },
  {
    queue: 'Q13',
    name: 'a written turn brings as many as are written, and rolls no die for it',
    find: '      let nSpawn=spawnCount(g);',
    replace:
      '      const written=g.written?g.written[g.turn-1]:undefined;\n      let nSpawn=written?written.length:spawnCount(g);',
  },
  {
    queue: 'Q13',
    name: 'a written turn rolls no die for a disease met before',
    find: '        const known=Object.keys(g.seen);',
    replace: '        const known=written?[]:Object.keys(g.seen);',
  },
  {
    queue: 'Q13',
    name: 'a written turn takes its card by name and leaves the deck alone',
    find: '        if(!c){ if(!g.deck.length) g.deck=shuffle(g.discard.splice(0));\n          c=g.deck.pop(); g.discard.push(c); }\n        c=respectWormCap(g, c);',
    replace:
      '        if(written) c=DECK_MASTER.find(x=>x.dz===written[k]);\n        if(!c){ if(!g.deck.length) g.deck=shuffle(g.discard.splice(0));\n          c=g.deck.pop(); g.discard.push(c); }\n        if(!written) c=respectWormCap(g, c);',
  },
  {
    queue: 'Q13',
    name: 'the draw that places the last written turn removes the field',
    find: '      if(!g.drawn) g.drawn={dz:"(no new infection)",__sentinel:true};',
    replace:
      '      if(written && g.written && g.turn>=g.written.length) delete g.written;\n      if(!g.drawn) g.drawn={dz:"(no new infection)",__sentinel:true};',
  },
  // Q21, SKIN, THE FIRST ORGAN BEYOND TODAY'S SEVEN, AND IT CHANGES NO GAME THAT DOES NOT PLAY IT
  // (Shantanu, 17 December 2026; docs/LOOK_PLAN.md §54; docs/DEVIATIONS.md #21): an organ fed straight
  // from Contact and a Wound, whose damage lets germs in one step further and, on Hard, may let one
  // more infection in. In a game whose pool names it, and no other. Six places in the original, as
  // in the port.
  {
    queue: 'Q21',
    name: 'the Skin, an organ fed straight from Contact and a Wound',
    find: '  kidneys: { name:"Kidneys",     kind:"vital",   integrity:3, branch:3, effect:"Lose 1 antibody each turn",    bio:"Damaged kidneys leak antibodies into the urine — a real cause of secondary immunodeficiency." },\n',
    replace:
      '  kidneys: { name:"Kidneys",     kind:"vital",   integrity:3, branch:3, effect:"Lose 1 antibody each turn",    bio:"Damaged kidneys leak antibodies into the urine — a real cause of secondary immunodeficiency." },\n  skin:    { name:"Skin",        kind:"defence", integrity:3, branch:3, effect:"Germs that enter by Contact or a Wound start one step further in. On Hard, one more infection may arrive", bio:"The skin is the body\'s first barrier. Broken or burned skin lets germs in faster and deeper, which is why burns so often become infected.", fedBy:["contact","wound"] },\n',
  },
  {
    queue: 'Q21',
    name: "the Skin's resident",
    find: 'kidneys:"Renal macrophage"};',
    replace: 'kidneys:"Renal macrophage",skin:"Dermal macrophage"};',
  },
  {
    queue: 'Q21',
    name: "an organ beyond the difficulty's set is in a game only when its pool names it",
    find: '  const organList = pool?organsFor(diff).filter(o=>pool.organs.includes(o)):organsFor(diff);\n',
    replace:
      '  const base=organsFor(diff);\n  const organList = pool?[...base,...Object.keys(ORGANS).filter(o=>!base.includes(o))].filter(o=>pool.organs.includes(o)):base;\n',
  },
  {
    queue: 'Q21',
    name: 'the organs fed straight from a way in, and a broken barrier',
    find: 'function kidneyLeak(g){',
    replace:
      'function surfaceOrgans(g,lane){ return g.organList.filter(o=>(ORGANS[o].fedBy||[]).includes(lane)); }\nfunction barrierBroken(g,lane){ return g.organList.some(o=>(lane?(ORGANS[o].fedBy||[]).includes(lane):!!ORGANS[o].fedBy) && damaged(g,o)); }\nfunction kidneyLeak(g){',
  },
  {
    queue: 'Q21',
    name: 'a germ for the Skin by Contact or a Wound lands on it; a broken barrier lets it in one step further',
    find: '  } else {\n    iv.zone="route"; iv.step=ROUTES[c.lane].len;\n  }\n  return iv;',
    replace:
      '  } else {\n    const declared=c.forced?[c.forced]:TROPISM[c.dz];\n    const surface=Array.isArray(declared)?surfaceOrgans(g,c.lane).find(o=>declared.includes(o)):undefined;\n    if(surface){ iv.zone="branch"; iv.organ=surface; iv.step=branchLen(surface); }\n    else { iv.zone="route"; iv.step=ROUTES[c.lane].len; }\n    if(barrierBroken(g,c.lane)) iv.step=Math.max(1,iv.step-1);\n  }\n  return iv;',
  },
  {
    queue: 'Q21',
    name: 'on Hard a broken barrier may let one more infection in',
    find: '      let nSpawn=written?written.length:spawnCount(g);\n',
    replace:
      '      let nSpawn=written?written.length:spawnCount(g);\n      if(!written && g.difficulty==="hard" && g.turn<=g.maxTurn && barrierBroken(g) && d6()===1){ nSpawn+=1; pushLog(g,`The broken skin lets one more infection in.`,"bad"); }\n',
  },
  // Q22, A CARD GOES TO ITS REAL ORGAN WHERE IT IS IN PLAY (Shantanu, 17 December 2026;
  // docs/LOOK_PLAN.md §55; docs/DEVIATIONS.md #22): a card on a stand-in organ goes to its real
  // organs when every one of them is in play, and to its stand-in otherwise. Every real row names an
  // organ only a pack brings, so a game of today's board reads TROPISM as before.
  {
    queue: 'Q22',
    name: 'where the stand-in cards really go',
    find: 'const CELL_KEYS=["macrophage",',
    replace:
      'const TROPISM_REAL={"Ringworm":["skin"],"Scabies":["skin"],"Molluscum contagiosum":["skin"],"Impetigo":["skin"],"Cellulitis":["skin"],"Guinea worm":["skin"],"Leprosy":["skin","brain"]};\n\nconst CELL_KEYS=["macrophage",',
  },
  {
    queue: 'Q22',
    name: 'a disease goes to its real organs when every one is in play',
    find: 'function rollOrgan(g, iv){\n  if(iv.forced && g.organs[iv.forced]) return iv.forced;   // amoebiasis always makes a LIVER abscess\n  let list = TROPISM[iv.disease];\n',
    replace:
      'function tropismOf(g,dz){ const real=TROPISM_REAL[dz]; return real&&real.every(o=>g.organList.includes(o))?real:TROPISM[dz]; }\nfunction rollOrgan(g, iv){\n  if(iv.forced && g.organs[iv.forced]) return iv.forced;   // amoebiasis always makes a LIVER abscess\n  let list = tropismOf(g,iv.disease);\n',
  },
  {
    queue: 'Q22',
    name: 'a germ for its real surface organ lands on it',
    find: '    const declared=c.forced?[c.forced]:TROPISM[c.dz];\n',
    replace: '    const declared=c.forced?[c.forced]:tropismOf(g,c.dz);\n',
  },
  // Q23, THE FIRST BATCH OF NEW CARDS, AND IT CHANGES NO GAME THAT IS NOT MADE OF THEIR PACK
  // (Shantanu, 17 December 2026: "New cards with no rule change, in batches"; docs/LOOK_PLAN.md
  // §56; docs/DEVIATIONS.md #23): ten cards in DECK_MORE, dealt only when a game is handed a pool,
  // and found by name wherever the engine looks a card up. Eleven places in the original, as in
  // the port.
  {
    queue: 'Q23',
    name: "the cards a pack brings beyond today's deck, and a card found by its name in either",
    find: '{dz:"Pathogen X",type:"virus",lane:"nose",novel:true},\n];\n',
    replace:
      '{dz:"Pathogen X",type:"virus",lane:"nose",novel:true},\n];\nconst DECK_MORE=[\n{dz:"Kyasanur forest disease",type:"virus",lane:"bite"},\n{dz:"Chandipura encephalitis",type:"virus",lane:"bite"},\n{dz:"MERS",type:"virus",lane:"nose"},\n{dz:"Human metapneumovirus",type:"virus",lane:"nose"},\n{dz:"Fifth disease",type:"virus",lane:"nose"},\n{dz:"Walking pneumonia",type:"bacteria",lane:"nose"},\n{dz:"Q fever",type:"bacteria",lane:"nose"},\n{dz:"Melioidosis",type:"bacteria",lane:"wound"},\n{dz:"Epidemic typhus",type:"bacteria",lane:"bite"},\n{dz:"Chinese liver fluke",type:"worm",lane:"gut"},\n];\nfunction cardNamed(dz){ return DECK_MASTER.find(c=>c.dz===dz)||DECK_MORE.find(c=>c.dz===dz); }\n',
  },
  {
    queue: 'Q23',
    name: 'where the new cards head for',
    find: '"Pathogen X":"any",\n};',
    replace:
      '"Pathogen X":"any",\n"Kyasanur forest disease":["liver","brain"],"Chandipura encephalitis":["brain"],"MERS":["lungs","kidneys"],"Human metapneumovirus":["lungs"],"Fifth disease":["marrow"],"Walking pneumonia":["lungs"],"Q fever":["lungs","liver","heart"],"Melioidosis":["lungs","liver","spleen"],"Epidemic typhus":["brain","heart"],"Chinese liver fluke":["liver"],\n};',
  },
  {
    queue: 'Q23',
    name: "the new cards' antigen classes",
    find: '"Molluscum contagiosum":"ENV","Endocarditis":"EXB",\n};',
    replace:
      '"Molluscum contagiosum":"ENV","Endocarditis":"EXB",\n"Kyasanur forest disease":"ENV","Chandipura encephalitis":"ENV","MERS":"ENV","Human metapneumovirus":"ENV","Fifth disease":"NAK","Walking pneumonia":"EXB","Q fever":"ICB","Melioidosis":"ICB","Epidemic typhus":"ICB","Chinese liver fluke":"EUK",\n};',
  },
  {
    queue: 'Q23',
    name: 'a pool may name a card a pack brings',
    find: '!DECK_MASTER.some(c=>!c.novel&&pool.diseases.includes(c.dz))',
    replace: '![...DECK_MASTER,...DECK_MORE].some(c=>!c.novel&&pool.diseases.includes(c.dz))',
  },
  {
    queue: 'Q23',
    name: "a game made of a pool deals the pack's cards, and today's game deals today's deck",
    find: 'deck:shuffle(DECK_MASTER.filter(c=>!c.novel&&(!pool||',
    replace:
      'deck:shuffle((pool?[...DECK_MASTER,...DECK_MORE]:DECK_MASTER).filter(c=>!c.novel&&(!pool||',
  },
  {
    queue: 'Q23',
    name: 'a written turn may name a card a pack brings',
    find: "if(!DECK_MASTER.some(c=>c.dz===dz)) throw new Error('newGame: no card is named",
    replace: "if(!cardNamed(dz)) throw new Error('newGame: no card is named",
  },
  {
    queue: 'Q23',
    name: 'a placed card may be one a pack brings',
    find: 'const c=DECK_MASTER.find(x=>x.dz===p.dz); if(!c||c.novel)',
    replace: 'const c=cardNamed(p.dz); if(!c||c.novel)',
  },
  {
    queue: 'Q23',
    name: 'a written turn takes a card a pack brings by its name',
    find: '        if(written) c=DECK_MASTER.find(x=>x.dz===written[k]);\n',
    replace: '        if(written) c=cardNamed(written[k]);\n',
  },
  {
    queue: 'Q23',
    name: 'a card a pack brings may come back',
    find: 'c=DECK_MASTER.find(x=>x.dz===dz) || null; }',
    replace: 'c=cardNamed(dz) || null; }',
  },
  {
    queue: 'Q23',
    name: 'a card a pack brings may be forced in',
    find: 'const card = (g.deck||[]).find(c=>c.dz===dz) || DECK_MASTER.find(c=>c.dz===dz);',
    replace: 'const card = (g.deck||[]).find(c=>c.dz===dz) || cardNamed(dz);',
  },
  {
    queue: 'Q23',
    name: 'no vaccine against a venom a pack brings',
    find: 'if((DECK_MASTER.find(x=>x.dz===dz)||{}).type==="venom")',
    replace: 'if((cardNamed(dz)||{}).type==="venom")',
  },
  // Q24, THE GUT (Shantanu, 17 December 2026; docs/LOOK_PLAN.md §57; docs/DEVIATIONS.md #24): an
  // organ fed straight from the Gut way in, built as the Skin was; the gut diseases' real organs; a
  // real row overrules the organ a card is forced to; and the extra infection on Hard says which
  // barrier let it in.
  {
    queue: 'Q24',
    name: 'the Gut, an organ fed straight from the Gut way in',
    find: 'fedBy:["contact","wound"] },\n',
    replace:
      'fedBy:["contact","wound"] },\n  gut:     { name:"Gut",         kind:"defence", integrity:3, branch:3, effect:"Germs that enter by the Gut start one step further in. On Hard, one more infection may arrive", bio:"The gut lining is a barrier. When it is damaged, germs get through faster, and the body\'s own gut bacteria can leak into the blood, a real cause of sepsis.", fedBy:["gut"] },\n',
  },
  {
    queue: 'Q24',
    name: "the Gut's resident",
    find: 'skin:"Dermal macrophage"};',
    replace: 'skin:"Dermal macrophage",gut:"Intestinal macrophage"};',
  },
  {
    queue: 'Q24',
    name: 'where the gut diseases really go',
    find: '"Leprosy":["skin","brain"]};',
    replace:
      '"Leprosy":["skin","brain"],"Cholera":["gut"],"Dysentery":["gut"],"Food poisoning":["gut"],"Rotavirus":["gut"],"Norovirus":["gut"],"Giardia":["gut"],"Whipworm":["gut"],"Stomach ulcer (H. pylori)":["gut"],"Amoebiasis":["gut","liver"],"Typhoid":["gut","liver","spleen"]};',
  },
  {
    queue: 'Q24',
    name: "a card's real organs overrule the organ it is forced to",
    find: 'forced:c.forced||null,',
    replace:
      'forced:(TROPISM_REAL[c.dz]&&TROPISM_REAL[c.dz].every(o=>g.organList.includes(o)))?null:(c.forced||null),',
  },
  {
    queue: 'Q24',
    name: 'a forced organ is read from the invader',
    find: '    const declared=c.forced?[c.forced]:tropismOf(g,c.dz);\n',
    replace: '    const declared=iv.forced?[iv.forced]:tropismOf(g,c.dz);\n',
  },
  {
    queue: 'Q24',
    name: 'the extra infection on Hard says which barrier let it in',
    find: 'pushLog(g,`The broken skin lets one more infection in.`,"bad");',
    replace:
      'if(damaged(g,"skin")) pushLog(g,`The broken skin lets one more infection in.`,"bad"); else pushLog(g,`The damaged gut lets one more infection in.`,"bad");',
  },
  // Q25, THE URINARY AND REPRODUCTIVE TRACT (Shantanu, 17 December 2026; docs/LOOK_PLAN.md §58;
  // docs/DEVIATIONS.md #25): an organ fed straight from the Contact way in, built as the Gut was;
  // the sexually transmitted cards' real organs; and the extra infection on Hard names the tract.
  {
    queue: 'Q25',
    name: 'the urinary and reproductive tract, an organ fed straight from Contact',
    find: 'fedBy:["gut"] },\n',
    replace:
      'fedBy:["gut"] },\n  tract:   { name:"Urinary and reproductive tract", kind:"defence", integrity:3, branch:3, effect:"Germs that enter by Contact start one step further in. On Hard, one more infection may arrive", bio:"The lining of the urinary and reproductive tract is a barrier. Once it is inflamed or sore, other germs get through it more easily, which is why one sexually transmitted infection raises the risk of catching another.", fedBy:["contact"] },\n',
  },
  {
    queue: 'Q25',
    name: "the tract's resident",
    find: 'gut:"Intestinal macrophage"};',
    replace: 'gut:"Intestinal macrophage",tract:"Mucosal macrophage"};',
  },
  {
    queue: 'Q25',
    name: 'where the sexually transmitted cards really go',
    find: '"Typhoid":["gut","liver","spleen"]};',
    replace:
      '"Typhoid":["gut","liver","spleen"],"Gonorrhoea":["tract"],"Chlamydia":["tract"],"Trichomoniasis":["tract"],"Human papillomavirus":["tract"],"Genital herpes":["tract","brain"],"Syphilis":["tract","brain","heart"]};',
  },
  {
    queue: 'Q25',
    name: 'the extra infection on Hard names the tract',
    find: 'else pushLog(g,`The damaged gut lets one more infection in.`,"bad");',
    replace:
      'else if(damaged(g,"gut")) pushLog(g,`The damaged gut lets one more infection in.`,"bad"); else pushLog(g,`The inflamed tract lets one more infection in.`,"bad");',
  },
  // Q26, THE LYMPH NODES AS PLACES (Shantanu, 17 December 2026; docs/LOOK_PLAN.md §59;
  // docs/DEVIATIONS.md #26): in a game whose pool brings the mechanic lymphNodes, the crossing of
  // every way in that has one is a node with its own health and its own macrophage; the node
  // diseases settle in it, wear it down, and close it when it is full or wrecked. Fourteen places in
  // the original, as in the port, and none of them changes a game without the nodes.
  {
    queue: 'Q26',
    name: "the lymph nodes' numbers, and the cards that settle in one",
    find: 'const LYMPH_STEP = 3;',
    replace:
      'const LYMPH_STEP = 3;\nconst LYMPH_NODES = { integrity:2, holds:2, damageEvery:2, lodges:["Plague","Glandular fever","HIV","Filariasis"], resident:"Lymph node macrophage" };',
  },
  {
    queue: 'Q26',
    name: 'a game whose pool brings them has a lymph node at every crossing',
    find: '  organList.forEach(o=>{ g.residents[o]={ organ:o, step:0, ate:false }; });  // step 0 = at the organ itself\n',
    replace:
      '  organList.forEach(o=>{ g.residents[o]={ organ:o, step:0, ate:false }; });  // step 0 = at the organ itself\n  if(pool && pool.mechanics && pool.mechanics.includes("lymphNodes")){ const nodes={}; ROUTE_KEYS.forEach(l=>{ if(LYMPH_GROUP[l] && ROUTES[l].len>=LYMPH_STEP) nodes[l]={ hp:LYMPH_NODES.integrity, max:LYMPH_NODES.integrity, clear:0, clock:LYMPH_NODES.damageEvery, ate:false }; }); g.nodes=nodes; }\n',
  },
  {
    queue: 'Q26',
    name: 'a card that lives in nodes settles in the node of its way in, while it has room',
    find: '            novel:!!c.novel};\n  if(c.type==="worm"){',
    replace:
      '            novel:!!c.novel};\n  if(lodgesInNode(g,c.dz,c.lane)){ iv.zone="route"; iv.step=LYMPH_STEP; iv.inNode=true; pushLog(g,`<b>${c.dz}</b> settled in the lymph node of the ${ROUTES[c.lane].name} route, which swells.`,"bad"); return iv; }\n  if(c.type==="worm"){',
  },
  {
    queue: 'Q26',
    name: "where the nodes are places the worm blocks its node, not every crossing; the nodes' queries",
    find: 'function lymphBlocked(g){ return g.flags.specials && g.invaders.some(iv=>iv.blocksLymph); }',
    replace:
      'function lymphBlocked(g){ return g.flags.specials && !g.nodes && g.invaders.some(iv=>iv.blocksLymph); }\nfunction inNode(g,lane){ return g.invaders.filter(iv=>iv.inNode && iv.lane===lane); }\nfunction lodgesInNode(g,dz,lane){ const node=g.nodes?g.nodes[lane]:undefined; if(!node || !LYMPH_NODES.lodges.includes(dz)) return false; return node.hp>0 && inNode(g,lane).length<LYMPH_NODES.holds; }\nfunction nodeClosed(g,lane){ const node=g.nodes?g.nodes[lane]:undefined; if(!node) return false; const held=inNode(g,lane); return node.hp<=0 || held.length>=LYMPH_NODES.holds || held.some(iv=>iv.blocksLymph); }\nfunction lymphCrossings(g,lane){ const partners=lymphPartners(lane); if(!g.nodes) return partners; if(nodeClosed(g,lane)) return []; return partners.filter(to=>!nodeClosed(g,to)); }\nfunction nodeEatable(g,lane){ const node=g.nodes?g.nodes[lane]:undefined; if(!node || node.hp<=0) return []; return inNode(g,lane).filter(iv=>iv.type==="virus" || (iv.type==="bacteria" && iv.tagged)); }',
  },
  {
    queue: 'Q26',
    name: 'a cell crosses only through open nodes',
    find: '    lymphPartners(c.lane).forEach(to=>{',
    replace: '    lymphCrossings(g,c.lane).forEach(to=>{',
  },
  {
    queue: 'Q26',
    name: 'the hop refuses a crossing through a closed node',
    find: '      const opts=lymphPartners(c.lane);',
    replace:
      '      const opts=lymphCrossings(g,c.lane);\n      if(!opts.length && lymphPartners(c.lane).length) return err("That lymph node is swollen shut: nothing can cross through it until it clears.");',
  },
  {
    queue: 'Q26',
    name: "a node's own macrophage eats free",
    find: '  if(apNow(g)<=0 && !freeNow && !resFree) return err("No Action Points.");',
    replace:
      '  const nodeFree = a.action==="nodeengulf" && !!g.nodes && !!g.nodes[a.lane] && !g.nodes[a.lane].ate;\n  if(apNow(g)<=0 && !freeNow && !resFree && !nodeFree) return err("No Action Points.");',
  },
  {
    queue: 'Q26',
    name: "the node's own macrophage engulfs one germ settled in its node",
    find: '      pushLog(g,`<b>${RESIDENT_NAME[a.organ]}</b> engulfed ${iv.disease} in the ${ORGANS[a.organ].name}.`,"good"); return ok(); }\n  }\n  return err("Unknown action.");',
    replace:
      '      pushLog(g,`<b>${RESIDENT_NAME[a.organ]}</b> engulfed ${iv.disease} in the ${ORGANS[a.organ].name}.`,"good"); return ok(); }\n    case "nodeengulf": {\n      const node=g.nodes?g.nodes[a.lane]:undefined; if(!node) return err("There is no lymph node there.");\n      if(node.hp<=0) return err("This lymph node is wrecked, and its macrophages with it, until it recovers.");\n      if(node.ate) return err(`The ${LYMPH_NODES.resident} has already engulfed in this lymph node this turn.`);\n      const list=nodeEatable(g,a.lane);\n      const iv=list.find(x=>x.id===a.invaderId) || list[0];\n      if(!iv) return err("Nothing it can engulf in this lymph node: it eats a virus or a coated bacterium.");\n      killInvader(g,iv,"resident"); present(g,1); node.ate=true;\n      pushLog(g,`The <b>${LYMPH_NODES.resident}</b> engulfed ${iv.disease} in the lymph node of the ${ROUTES[a.lane].name} route.`,"good"); return ok(); }\n  }\n  return err("Unknown action.");',
  },
  {
    queue: 'Q26',
    name: 'what lives in a node wears it down, and a wrecked node spills it out',
    find: '    if(bites.length) snap("Worms feed");\n  }\n',
    replace:
      '    if(bites.length) snap("Worms feed");\n  }\n  if(g.nodes){\n    for(const l of Object.keys(g.nodes)){ const node=g.nodes[l]; const held=inNode(g,l);\n      if(!node || !held.length) continue;\n      node.clear=0; node.clock-=1; if(node.clock>0) continue;\n      node.clock=LYMPH_NODES.damageEvery; node.hp=Math.max(0,node.hp-1);\n      if(node.hp>0) pushLog(g,`The lymph node of the ${ROUTES[l].name} route is worn down by what lives in it: ${node.hp}/${node.max}.`,"bad");\n      else { held.forEach(iv=>{ delete iv.inNode; }); pushLog(g,`The lymph node of the ${ROUTES[l].name} route is wrecked. What lived in it spills out, and nothing crosses there until it recovers.`,"bad"); }\n    }\n  }\n',
  },
  {
    queue: 'Q26',
    name: 'germs ride the lymph only through open nodes, and never out of one',
    find: '&& !iv.lodged && iv.type!=="malaria" && lymphPartners(iv.lane).length);',
    replace:
      '&& !iv.lodged && !iv.inNode && iv.type!=="malaria" && lymphCrossings(g,iv.lane).length);',
  },
  {
    queue: 'Q26',
    name: 'a germ spreading along the lymph picks among the open crossings',
    find: '        const partners=lymphPartners(iv.lane);',
    replace: '        const partners=lymphCrossings(g,iv.lane);',
  },
  {
    queue: 'Q26',
    name: 'a germ settled in a node does not march',
    find: '    if(iv.lodged) return;   // a lodged worm stays put and does chronic damage instead of marching\n',
    replace:
      '    if(iv.lodged) return;   // a lodged worm stays put and does chronic damage instead of marching\n    if(iv.inNode) return;\n',
  },
  {
    queue: 'Q26',
    name: 'a node that holds nothing recovers as an organ does, never on Hard',
    find: '  });\n  const next=g.turn+1;',
    replace:
      '  });\n  if(g.nodes){\n    for(const l of Object.keys(g.nodes)){ const node=g.nodes[l];\n      if(!node || inNode(g,l).length) continue;\n      node.clock=LYMPH_NODES.damageEvery; node.clear+=1;\n      if(regrows && node.hp<node.max && node.clear>=HEAL_AFTER){ node.hp+=1; node.clear=0; pushLog(g,`The lymph node of the ${ROUTES[l].name} route recovered: ${node.hp}/${node.max}.`,"good"); }\n    }\n  }\n  const next=g.turn+1;',
  },
  {
    queue: 'Q26',
    name: "each node's macrophage may eat once a turn",
    find: '  for(const o in g.residents){ g.residents[o].ate=false; }   // each resident may engulf once (free) per turn\n',
    replace:
      '  for(const o in g.residents){ g.residents[o].ate=false; }   // each resident may engulf once (free) per turn\n  if(g.nodes){ for(const l in g.nodes){ g.nodes[l].ate=false; } }\n',
  },
  {
    queue: 'Q26',
    name: 'the view carries the nodes, in a game that has them',
    find: 'won:g.won, lost:g.lost };',
    replace: 'won:g.won, lost:g.lost, ...(g.nodes?{nodes:clone(g.nodes)}:{}) };',
  },
  // Q27, THE BODY'S OWN FLORA (Shantanu, 18 December 2026; docs/LOOK_PLAN.md §60;
  // docs/DEVIATIONS.md #27): in a game whose pool brings the mechanic ownFlora, a card that lives
  // harmlessly on the body comes through no door, but out of its home; a damaged home lets one of
  // its own germs out on a roll of 1; and one that reaches the tract uncoated climbs on toward the
  // kidneys. None of it changes a game without the mechanic.
  {
    queue: 'Q27',
    name: "the body's own flora, six cards a pack brings",
    find: '{dz:"Chinese liver fluke",type:"worm",lane:"gut"},\n];\n',
    replace:
      '{dz:"Chinese liver fluke",type:"worm",lane:"gut"},\n{dz:"Urinary infection (E. coli)",type:"bacteria",lane:"gut"},\n{dz:"Enterococcal infection",type:"bacteria",lane:"gut"},\n{dz:"Klebsiella pneumonia",type:"bacteria",lane:"gut"},\n{dz:"Abdominal abscess",type:"bacteria",lane:"gut"},\n{dz:"Line infection (Staph epidermidis)",type:"bacteria",lane:"contact"},\n{dz:"Endocarditis from mouth bacteria",type:"bacteria",lane:"blood"},\n];\n',
  },
  {
    queue: 'Q27',
    name: 'where the own-flora cards head for',
    find: '"Chinese liver fluke":["liver"],\n};',
    replace:
      '"Chinese liver fluke":["liver"],\n"Urinary infection (E. coli)":["kidneys"],"Enterococcal infection":["kidneys","heart"],"Klebsiella pneumonia":["lungs"],"Abdominal abscess":["liver"],"Line infection (Staph epidermidis)":["heart"],"Endocarditis from mouth bacteria":["heart"],\n};',
  },
  {
    queue: 'Q27',
    name: "the own-flora cards' antigen classes",
    find: '"Chinese liver fluke":"EUK",\n};',
    replace:
      '"Chinese liver fluke":"EUK",\n"Urinary infection (E. coli)":"EXB","Enterococcal infection":"EXB","Klebsiella pneumonia":"EXB","Abdominal abscess":"EXB","Line infection (Staph epidermidis)":"EXB","Endocarditis from mouth bacteria":"EXB",\n};',
  },
  {
    queue: 'Q27',
    name: "a urinary infection's real organ, the flora's homes, and a germ's home in play",
    find: '"Syphilis":["tract","brain","heart"]};',
    replace:
      '"Syphilis":["tract","brain","heart"],"Urinary infection (E. coli)":["tract"]};\nconst FLORA={"Urinary infection (E. coli)":"gut","Enterococcal infection":"gut","Klebsiella pneumonia":"gut","Abdominal abscess":"gut","Line infection (Staph epidermidis)":"skin","Endocarditis from mouth bacteria":"mouth","Endocarditis":"skin","Candida":"gut"};\nfunction floraHome(g,dz){ if(!g.flora) return null; const home=FLORA[dz]; if(!home) return null; return home==="mouth"||g.organList.includes(home)?home:null; }',
  },
  {
    queue: 'Q27',
    name: "a game whose pool brings it has the body's own flora",
    find: '; g.nodes=nodes; }\n',
    replace:
      '; g.nodes=nodes; }\n  if(pool && pool.mechanics && pool.mechanics.includes("ownFlora")) g.flora=true;\n',
  },
  {
    queue: 'Q27',
    name: 'an own germ gets out of its home, onto a surface organ it heads for or into the blood',
    find: '    if(step===0){ iv.lodged=true; iv.wormClock=WORM_DAMAGE_EVERY; }\n  } else {\n',
    replace:
      '    if(step===0){ iv.lodged=true; iv.wormClock=WORM_DAMAGE_EVERY; }\n  } else if(floraHome(g,c.dz)){\n    iv.flora=floraHome(g,c.dz);\n    const declared=iv.forced?[iv.forced]:tropismOf(g,c.dz);\n    const surface=Array.isArray(declared)?declared.find(o=>g.organList.includes(o)&&(ORGANS[o].fedBy||[]).length>0):undefined;\n    if(surface){ iv.zone="branch"; iv.organ=surface; iv.step=branchLen(surface); }\n    else { iv.zone="hub"; iv.step=0; }\n  } else {\n',
  },
  {
    queue: 'Q27',
    name: 'an own germ came through no door, and its line says so',
    find: '        const entryMsg = c.type==="worm"\n',
    replace:
      '        const entryMsg = iv.flora\n          ? `Infection: <b>${c.dz}</b> got out of place. It lives harmlessly on your own body.`\n          : c.type==="worm"\n',
  },
  // Found 26 December 2026 in the whole body: the line above names the organ a worm burrows into, and
  // a filarial worm that settles in a lymph node (Q26) has none, so the draw threw. Its arrival is
  // said as any other's. Here and not with Q26's, because it edits the line Q27 has just written.
  {
    queue: 'Q26',
    name: 'a worm that settles in a node has no organ to be said to burrow into',
    find: '          : c.type==="worm"\n',
    replace: '          : c.type==="worm" && iv.organ\n',
  },
  {
    queue: 'Q27',
    name: 'an own germ that reaches the tract uncoated is not spent there',
    find: '    org.hp=Math.max(0,org.hp-1); org.clear=0; g.stats.organHits++;\n    g.invaders=g.invaders.filter(x=>x.id!==iv.id);\n',
    replace:
      '    org.hp=Math.max(0,org.hp-1); org.clear=0; g.stats.organHits++;\n    const climbs=!!iv.flora && iv.organ==="tract" && !iv.tagged && g.organList.includes("kidneys");\n    if(!climbs) g.invaders=g.invaders.filter(x=>x.id!==iv.id);\n',
  },
  {
    queue: 'Q27',
    name: 'it climbs toward the kidneys; and a damaged home lets one of its own germs out',
    find: '    if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n  });\n  if(arrivals.length) snap("Organ damage");\n',
    replace:
      '    if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n    if(climbs){ iv.organ="kidneys"; iv.zone="branch"; iv.step=branchLen("kidneys");\n      pushLog(g,`<b>${iv.disease}</b> climbed from the ${ORGANS.tract.name} toward the <b>${ORGANS.kidneys.name}</b>.`,"bad"); }\n  });\n  if(arrivals.length) snap("Organ damage");\n  if(g.flora && g.turn<=g.maxTurn && !g.organList.some(o=>g.organs[o].hp<=0)){\n    const dice=[];\n    g.organList.forEach(o=>{ if(!damaged(g,o)) return;\n      const fromDeck=g.deck.filter(c=>floraHome(g,c.dz)===o); const fromDiscard=g.discard.filter(c=>floraHome(g,c.dz)===o);\n      const pool=fromDeck.length?fromDeck:fromDiscard; if(!pool.length) return;\n      const r=d6(); const hit=r===1; dice.push({label:ORGANS[o].name,face:r,hit}); if(!hit) return;\n      const c=pool[Math.floor(Math.random()*pool.length)];\n      if(fromDeck.length){ g.deck.splice(g.deck.indexOf(c),1); g.discard.push(c); }\n      const iv=makeInvader(g,c); if(memoryHit(g,c.dz) && c.type!=="venom") iv.remembered=true;\n      g.invaders.push(iv); g.everInfected=true; g.seen[c.dz]=true;\n      pushLog(g,`The damaged <b>${ORGANS[o].name}</b> let one of its own germs out: <b>${c.dz}</b>.`,"bad");\n    });\n    if(dice.length) snap("Own germs get out",dice);\n  }\n',
  },
  // Q28, THE EYES (Shantanu, 18 December 2026; docs/LOOK_PLAN.md §62; docs/DEVIATIONS.md #28): an
  // organ fed straight from Contact, a Bite and a Wound, of a kind of its own, sense, so no barrier.
  // While damaged, a new infection arrives unseen until a cell reaches it; inflammation there (a
  // granule blast or a NET on its branch) scars it. Three cards, and Trachoma, Conjunctivitis and
  // Toxoplasmosis go to it where it is in play. None of it changes a game without the Eyes.
  {
    queue: 'Q28',
    name: 'the Eyes, an organ fed straight from Contact, a Bite and a Wound, and no barrier',
    find: 'fedBy:["contact"] },\n',
    replace:
      'fedBy:["contact"] },\n  eyes:    { name:"Eyes", kind:"sense", integrity:2, branch:2, effect:"While the eyes are damaged, new infections arrive unseen: you cannot tell what one is until a cell reaches it", bio:"The eye is a window the body keeps clear. To protect it, the body holds back inflammation there, which is called immune privilege, because inflammation scars the eye. A scarred eye sees less, and that is how trachoma and river blindness blind people.", fedBy:["contact","bite","wound"] },\n',
  },
  {
    queue: 'Q28',
    name: "the Eyes' resident",
    find: 'tract:"Mucosal macrophage"};',
    replace: 'tract:"Mucosal macrophage",eyes:"Ocular macrophage"};',
  },
  {
    queue: 'Q28',
    name: 'three cards the eyes pack brings',
    find: '{dz:"Endocarditis from mouth bacteria",type:"bacteria",lane:"blood"},\n];\n',
    replace:
      '{dz:"Endocarditis from mouth bacteria",type:"bacteria",lane:"blood"},\n{dz:"River blindness",type:"worm",lane:"bite"},\n{dz:"Fungal keratitis",type:"fungus",lane:"wound"},\n{dz:"Acanthamoeba keratitis",type:"parasite",lane:"contact"},\n];\n',
  },
  {
    queue: 'Q28',
    name: 'where the eye cards head for',
    find: '"Endocarditis from mouth bacteria":["heart"],\n};',
    replace:
      '"Endocarditis from mouth bacteria":["heart"],\n"River blindness":["eyes"],"Fungal keratitis":["eyes"],"Acanthamoeba keratitis":["eyes"],\n};',
  },
  {
    queue: 'Q28',
    name: "the eye cards' antigen classes",
    find: '"Endocarditis from mouth bacteria":"EXB",\n};',
    replace:
      '"Endocarditis from mouth bacteria":"EXB",\n"River blindness":"EUK","Fungal keratitis":"EUK","Acanthamoeba keratitis":"EUK",\n};',
  },
  {
    queue: 'Q28',
    name: 'where the eye diseases really go',
    find: '"Urinary infection (E. coli)":["tract"]};',
    replace:
      '"Urinary infection (E. coli)":["tract"],"Trachoma":["eyes"],"Conjunctivitis":["eyes"],"Toxoplasmosis":["brain","eyes"]};',
  },
  {
    queue: 'Q28',
    name: 'the Eyes are no barrier, and whether they are damaged',
    find: 'function barrierBroken(g,lane){ return g.organList.some(o=>(lane?',
    replace:
      'function eyesDamaged(g){ return !!g.organs.eyes && damaged(g,"eyes"); }\nfunction barrierBroken(g,lane){ return g.organList.some(o=>ORGANS[o].kind!=="sense" && (lane?',
  },
  {
    queue: 'Q28',
    name: 'after anything is done, a cell that stands with an unseen infection sees it',
    find: 'function applyAction(g,a){\n  if(g.won||g.lost) return err("Game over.");\n',
    replace:
      'function applyAction(g,a){ const result=actRaw(g,a); if(g.organs.eyes) revealBySight(g); return result; }\nfunction revealBySight(g){ g.invaders.forEach(iv=>{ if(!iv.unseen) return; const near=Object.values(g.cells).some(c=>c.alive!==false && samePlace(iv,c)); if(!near) return; delete iv.unseen; g.seen[iv.disease]=true; pushLog(g,`Up close, your cells can see it: <b>${iv.disease}</b>.`,"good"); }); }\nfunction privilegeScar(g){ const org=g.organs.eyes; if(!org) return; org.hp=Math.max(0,org.hp-1); org.clear=0; pushLog(g,`Inflammation scarred the <b>${ORGANS.eyes.name}</b>, where the body tries to keep it calm: integrity ${org.hp}/${org.max}.`,"bad"); }\nfunction actRaw(g,a){\n  if(g.won||g.lost) return err("Game over.");\n',
  },
  {
    queue: 'Q28',
    name: 'with the eyes damaged a new infection arrives unseen, and its line says so',
    find: '        const iv=makeInvader(g, c);\n        if(iv.type==="worm") noteWorm(g);\n        const entryMsg = iv.flora\n',
    replace:
      '        const iv=makeInvader(g, c);\n        if(iv.type==="worm") noteWorm(g);\n        if(eyesDamaged(g) && !(memoryHit(g,c.dz) && c.type!=="venom")) iv.unseen=true;\n        const entryMsg = iv.unseen\n          ? `An unseen infection entered. With your eyes damaged, you cannot see what it is.`\n          : iv.flora\n',
  },
  {
    queue: 'Q28',
    name: "an unseen infection's card is drawn face down",
    find: '        if(k===0) g.drawn=c; g.drawnList.push(c);\n        g.seen[c.dz]=true;\n',
    replace:
      '        const shown=iv.unseen?{...c,unseen:true}:c;\n        if(k===0) g.drawn=shown; g.drawnList.push(shown);\n        g.seen[c.dz]=g.seen[c.dz]===true||!iv.unseen;\n',
  },
  {
    queue: 'Q28',
    name: "a granule blast on the Eyes' branch scars them",
    find: '        pushLog(g,`The granule blast also burned the <b>${ORGANS[iv.organ].name}</b> \u2014 integrity ${org.hp}/${org.max}.`,"bad");\n      }\n',
    replace:
      '        pushLog(g,`The granule blast also burned the <b>${ORGANS[iv.organ].name}</b> \u2014 integrity ${org.hp}/${org.max}.`,"bad");\n      }\n      else if(iv.zone==="branch" && iv.organ==="eyes" && g.organs.eyes) privilegeScar(g);\n',
  },
  {
    queue: 'Q28',
    name: "a NET cast on the Eyes' branch scars them",
    find: '      here.forEach(iv=>killInvader(g,iv,"net")); present(g,1);\n',
    replace:
      '      here.forEach(iv=>killInvader(g,iv,"net"));\n      if(n.zone==="branch" && n.organ==="eyes" && g.organs.eyes) privilegeScar(g);\n      present(g,1);\n',
  },
  // Q29, BONES AND JOINTS (Shantanu, 18 December 2026; docs/LOOK_PLAN.md §63; docs/DEVIATIONS.md
  // #29): an organ of a kind of its own, structure, fed from the blood and straight from a Wound, and
  // no barrier. Damaged, it costs nothing but time: it recovers after 4 clear turns, not 2. Three
  // cards, and Chikungunya, Lyme disease and Brucellosis go to it where it is in play. None of it
  // changes a game without bones and joints.
  {
    queue: 'Q29',
    name: 'bones and joints, an organ fed from the blood and a Wound, slow to heal, and no barrier',
    find: 'fedBy:["contact","bite","wound"] },\n',
    replace:
      'fedBy:["contact","bite","wound"] },\n  bones:   { name:"Bones and joints", kind:"structure", integrity:3, branch:3, effect:"Slow to heal: it recovers only after 4 clear turns, not 2", bio:"Bone and the inside of a joint have a poor blood supply, so the body\'s defences reach them slowly and an infection there is hard to clear. Bone also heals slowly: a broken or infected bone takes weeks or months to mend.", fedBy:["wound"], healAfter:4 },\n',
  },
  {
    queue: 'Q29',
    name: "bones and joints' resident",
    find: 'eyes:"Ocular macrophage"};',
    replace: 'eyes:"Ocular macrophage",bones:"Osteal macrophage"};',
  },
  {
    queue: 'Q29',
    name: 'three cards the bones pack brings',
    find: '{dz:"Acanthamoeba keratitis",type:"parasite",lane:"contact"},\n];\n',
    replace:
      '{dz:"Acanthamoeba keratitis",type:"parasite",lane:"contact"},\n{dz:"Septic arthritis",type:"bacteria",lane:"blood"},\n{dz:"Osteomyelitis",type:"bacteria",lane:"wound"},\n{dz:"Mycetoma",type:"fungus",lane:"wound"},\n];\n',
  },
  {
    queue: 'Q29',
    name: 'where the bone cards head for',
    find: '"Acanthamoeba keratitis":["eyes"],\n};',
    replace:
      '"Acanthamoeba keratitis":["eyes"],\n"Septic arthritis":["bones"],"Osteomyelitis":["bones"],"Mycetoma":["bones"],\n};',
  },
  {
    queue: 'Q29',
    name: "the bone cards' antigen classes",
    find: '"Acanthamoeba keratitis":"EUK",\n};',
    replace:
      '"Acanthamoeba keratitis":"EUK",\n"Septic arthritis":"EXB","Osteomyelitis":"EXB","Mycetoma":"EUK",\n};',
  },
  {
    queue: 'Q29',
    name: 'where the bone and joint diseases really go',
    find: '"Toxoplasmosis":["brain","eyes"]};',
    replace:
      '"Toxoplasmosis":["brain","eyes"],"Chikungunya":["bones"],"Lyme disease":["bones","brain","heart"],"Brucellosis":["bones","spleen","liver"]};',
  },
  {
    queue: 'Q29',
    name: 'only a defence organ is a barrier',
    find: 'g.organList.some(o=>ORGANS[o].kind!=="sense" && (lane?',
    replace: 'g.organList.some(o=>ORGANS[o].kind==="defence" && (lane?',
  },
  {
    queue: 'Q29',
    name: 'an organ may name the clear turns it needs to heal',
    find: '    org.clear=(org.clear||0)+1;\n    if(regrows && org.hp<org.max && org.clear>=HEAL_AFTER){',
    replace:
      '    org.clear=(org.clear||0)+1;\n    const healAfter=ORGANS[o].healAfter||HEAL_AFTER;\n    if(regrows && org.hp<org.max && org.clear>=healAfter){',
  },
  {
    queue: 'Q29',
    name: 'on Hard, it compensates after as many',
    find: '    } else if(!regrows && org.hp<org.max && !org.compensated && org.clear>=HEAL_AFTER){',
    replace:
      '    } else if(!regrows && org.hp<org.max && !org.compensated && org.clear>=healAfter){',
  },
  // Q30, FROM MOTHER TO BABY (Shantanu, 18 December 2026; docs/LOOK_PLAN.md §64; docs/DEVIATIONS.md
  // #30): in a game whose pool brings the mechanic newborn, the body is a newborn. Every antibody
  // store starts full with its mother's antibodies, and her cards arrive on the first turns, one a
  // turn, across the placenta into the blood or during birth by Contact. Three cards come only from
  // her. None of it changes a game without the mechanic.
  {
    queue: 'Q30',
    name: 'three cards the newborn pack brings',
    find: '{dz:"Mycetoma",type:"fungus",lane:"wound"},\n];\n',
    replace:
      '{dz:"Mycetoma",type:"fungus",lane:"wound"},\n{dz:"Group B strep sepsis",type:"bacteria",lane:"contact"},\n{dz:"Neonatal herpes",type:"hidden",lane:"contact"},\n{dz:"Newborn eye infection",type:"bacteria",lane:"contact"},\n];\n',
  },
  {
    queue: 'Q30',
    name: "where the newborn's cards head for",
    find: '"Septic arthritis":["bones"],"Osteomyelitis":["bones"],"Mycetoma":["bones"],\n};',
    replace:
      '"Septic arthritis":["bones"],"Osteomyelitis":["bones"],"Mycetoma":["bones"],\n"Group B strep sepsis":["lungs","brain"],"Neonatal herpes":["skin","eyes","brain"],"Newborn eye infection":["eyes"],\n};',
  },
  {
    queue: 'Q30',
    name: "the newborn's cards' antigen classes",
    find: '"Septic arthritis":"EXB","Osteomyelitis":"EXB","Mycetoma":"EUK",\n};',
    replace:
      '"Septic arthritis":"EXB","Osteomyelitis":"EXB","Mycetoma":"EUK",\n"Group B strep sepsis":"EXB","Neonatal herpes":"ENV","Newborn eye infection":"EXB",\n};',
  },
  {
    queue: 'Q30',
    name: 'what the mother passes on, and how',
    find: 'return home==="mouth"||g.organList.includes(home)?home:null; }',
    replace:
      'return home==="mouth"||g.organList.includes(home)?home:null; }\nconst MOTHER={"turns":3,"cards":{"Rubella":{"route":"placenta","organs":["heart","brain","eyes"]},"Cytomegalovirus":{"route":"placenta","organs":["brain","liver","eyes"]},"Toxoplasmosis":{"route":"placenta","organs":["brain","eyes"]},"Syphilis":{"route":"placenta","organs":["bones","liver","skin","brain"]},"Zika":{"route":"placenta","organs":["brain","eyes"]},"Listeria":{"route":"placenta","organs":["brain","lungs"]},"HIV":{"route":"birth"},"Hepatitis B":{"route":"birth","organs":["liver"]},"Gonorrhoea":{"route":"birth","organs":["eyes"]},"Chlamydia":{"route":"birth","organs":["eyes","lungs"]},"Group B strep sepsis":{"route":"birth","organs":["lungs","brain"],"only":true},"Neonatal herpes":{"route":"birth","organs":["skin","eyes","brain"],"only":true},"Newborn eye infection":{"route":"birth","organs":["eyes"],"only":true}}};',
  },
  {
    queue: 'Q30',
    name: 'a germ from the mother heads for where it goes in a newborn',
    find: '  let list = tropismOf(g,iv.disease);\n',
    replace:
      '  let list = (iv.mother && MOTHER.cards[iv.disease] && MOTHER.cards[iv.disease].organs) || tropismOf(g,iv.disease);\n',
  },
  {
    queue: 'Q30',
    name: 'a germ from the mother comes by no way in of its own',
    find: 'function makeInvader(g, c){',
    replace: 'function makeInvader(g, c, mother){',
  },
  {
    queue: 'Q30',
    name: 'across the placenta into the blood, or during birth by Contact',
    find: '            novel:!!c.novel};\n  if(lodgesInNode(g,c.dz,c.lane))',
    replace:
      '            novel:!!c.novel};\n  if(mother){\n    iv.mother=mother; iv.forced=null;\n    if(mother==="placenta"){ iv.lane="blood"; iv.zone="hub"; iv.step=0; return iv; }\n    iv.lane="contact";\n    const declared=(MOTHER.cards[c.dz]&&MOTHER.cards[c.dz].organs)||tropismOf(g,c.dz);\n    const surface=Array.isArray(declared)?surfaceOrgans(g,"contact").find(o=>declared.includes(o)):undefined;\n    if(surface){ iv.zone="branch"; iv.organ=surface; iv.step=branchLen(surface); }\n    else if(lodgesInNode(g,c.dz,"contact")){ iv.zone="route"; iv.step=LYMPH_STEP; iv.inNode=true; pushLog(g,`<b>${c.dz}</b> settled in the lymph node of the ${ROUTES.contact.name} route, which swells.`,"bad"); }\n    else { iv.zone="route"; iv.step=ROUTES.contact.len; }\n    return iv;\n  }\n  if(lodgesInNode(g,c.dz,c.lane))',
  },
  {
    queue: 'Q30',
    name: 'a card that comes only from the mother is never dealt',
    find: '.filter(c=>!c.novel&&(!pool||pool.diseases.includes(c.dz)))',
    replace:
      '.filter(c=>!c.novel&&!(MOTHER.cards[c.dz]&&MOTHER.cards[c.dz].only)&&(!pool||pool.diseases.includes(c.dz)))',
  },
  {
    queue: 'Q30',
    name: "a newborn carries its mother's antibodies, and her cards arrive first",
    find: 'or the body is lost).`,"big");\n  return g;\n}',
    replace:
      'or the body is lost).`,"big");\n  if(pool && pool.mechanics && pool.mechanics.includes("newborn")){\n    g.newborn=true;\n    FAM_KEYS.forEach(f=>{ g.ab[f]=capFam(g,f); });\n    pushLog(g,`A newborn: the baby carries its mother\'s antibodies, so every store is full.`,"good");\n    if(!cfg.written){ const hers=Object.keys(MOTHER.cards).filter(dz=>pool.diseases.includes(dz)); const picked=shuffle(hers).slice(0,MOTHER.turns); if(picked.length){ g.written=picked.map(dz=>[dz]); g.mother=picked.length; } }\n  }\n  return g;\n}',
  },
  {
    queue: 'Q30',
    name: 'a card that comes only from the mother never comes back',
    find: 'const pool=known.filter(dz=>dz!=="Pathogen X");',
    replace:
      'const pool=known.filter(dz=>dz!=="Pathogen X"&&!(MOTHER.cards[dz]&&MOTHER.cards[dz].only));',
  },
  {
    queue: 'Q30',
    name: "on the mother's written turns, her cards come her way",
    find: '        const iv=makeInvader(g, c);\n        if(iv.type==="worm") noteWorm(g);',
    replace:
      '        const fromMother=(written && g.mother && g.turn<=g.mother && MOTHER.cards[c.dz])?MOTHER.cards[c.dz].route:undefined;\n        const iv=makeInvader(g, c, fromMother);\n        if(iv.type==="worm") noteWorm(g);',
  },
  {
    queue: 'Q30',
    name: 'the draw says the baby caught it from its mother',
    find: '          : iv.flora\n          ? ',
    replace:
      '          : iv.mother==="placenta"\n          ? `Infection: <b>${c.dz}</b> passed from the mother to the baby, across the placenta.`\n          : iv.mother\n          ? `Infection: <b>${c.dz}</b> passed from the mother to the baby during birth.`\n          : iv.flora\n          ? ',
  },
  {
    queue: 'Q30',
    name: "the mother's turns end with the writing",
    find: 'if(written && g.written && g.turn>=g.written.length) delete g.written;',
    replace:
      'if(written && g.written && g.turn>=g.written.length){ delete g.written; delete g.mother; }',
  },
  // Q31, THE WEAKENED BODY (Shantanu, 18 December 2026; docs/LOOK_PLAN.md §65; docs/DEVIATIONS.md
  // #31): in a game whose pool brings the mechanic weakened, the body starts with one or two
  // long-term conditions drawn at random, each weakening a real part of the immune system all game
  // and dealing its opportunists a second time. None of it changes a game without the mechanic.
  {
    queue: 'Q31',
    name: 'the long-term conditions a weakened body may start with',
    find: '"Newborn eye infection":{"route":"birth","organs":["eyes"],"only":true}}};',
    replace:
      '"Newborn eye infection":{"route":"birth","organs":["eyes"],"only":true}}};\nconst CONDITIONS={"most":2,"list":{"chemotherapy":{"name":"Chemotherapy","tell":"Few neutrophils: the Neutrophil takes twice as long to come back.","neutrophilWait":2,"opportunists":["Aspergillosis","Candida"]},"hiv":{"name":"Advanced HIV","tell":"Few helper T-cells: the Helper T-Cell helps no one, and the Killer T-Cell reaches one step less.","noHelper":true,"killerRangeLess":1,"opportunists":["Pneumocystis pneumonia","Cryptococcus","Toxoplasmosis","Cytomegalovirus","Tuberculosis"]},"transplant":{"name":"Transplant medicines","tell":"They stop the body rejecting a new organ: each Produce makes one fewer antibody, and no memory can form.","produceLess":1,"noMemory":true,"opportunists":["Cytomegalovirus","Aspergillosis"]},"noSpleen":{"name":"No working spleen","tell":"The Spleen is damaged for the whole game, and bacteria divide more easily.","chronic":"spleen","opportunists":["Pneumonia","Meningitis"]},"diabetes":{"name":"Diabetes","tell":"Organs recover twice as slowly, and germs that enter through the skin start one step further in.","healSlower":2,"furtherIn":["contact","wound"],"opportunists":["Mucormycosis"]},"malnutrition":{"name":"Malnutrition","tell":"One fewer Action Point every turn, and each antibody store holds one fewer.","apLess":1,"capLess":1,"opportunists":[]},"oldAge":{"name":"Old age","tell":"The immune system has aged: one fewer Action Point every turn, and no memory can form.","apLess":1,"noMemory":true,"opportunists":["Listeria","Tuberculosis"]}}};',
  },
  {
    queue: 'Q31',
    name: 'advanced HIV has destroyed the helper T-cells before the game began, and what each condition does',
    find: 'function hivActive(g){ return g.flags.specials',
    replace:
      'function conditionsOf(g){ return (g.conditions||[]).map(k=>CONDITIONS.list[k]).filter(Boolean); }\nfunction conditionHas(g,k){ return conditionsOf(g).some(c=>!!c[k]); }\nfunction conditionLess(g,k){ return conditionsOf(g).reduce((n,c)=>n+(c[k]||0),0); }\nfunction conditionTimes(g,k){ return conditionsOf(g).reduce((n,c)=>n*(c[k]||1),1); }\nfunction conditionFurtherIn(g,lane){ return conditionsOf(g).some(c=>(c.furtherIn||[]).includes(lane)); }\nfunction hivActive(g){ if(conditionHas(g,"noHelper")) return true; return g.flags.specials',
  },
  {
    queue: 'Q31',
    name: 'malnutrition: a store holds fewer',
    find: 'function capFam(g,f){ let c=(AB_CAP_FAM_BY_DIFF[g.difficulty]||AB_CAP_FAM);',
    replace:
      'function capFam(g,f){ let c=(AB_CAP_FAM_BY_DIFF[g.difficulty]||AB_CAP_FAM); c=Math.max(1,c-conditionLess(g,"capLess"));',
  },
  {
    queue: 'Q31',
    name: 'transplant medicines: one fewer a Produce',
    find: '  return Math.min(base, capRate); }',
    replace: '  return Math.max(1, Math.min(base, capRate)-conditionLess(g,"produceLess")); }',
  },
  {
    queue: 'Q31',
    name: 'the breakdown says a condition made fewer',
    find: 'r=capRate; capped=true; }\n',
    replace:
      'r=capRate; capped=true; }\n  { const less=Math.min(conditionLess(g,"produceLess"),r-1); if(less>0){ r-=less; effects.push({label:"A long-term condition", delta:-less, kind:"penalty"}); } }\n',
  },
  {
    queue: 'Q31',
    name: 'the breakdown says a condition holds fewer',
    find: 'if(g.fx&&g.fx.capTurns>0) capReasons.push("a temporary effect"); }',
    replace:
      'if(g.fx&&g.fx.capTurns>0) capReasons.push("a temporary effect"); if(conditionLess(g,"capLess")>0) capReasons.push("a long-term condition"); }',
  },
  {
    queue: 'Q31',
    name: 'advanced HIV: the Killer T-Cell reaches less',
    find: '+ (helperWith(g,"tcell")?1:0);',
    replace: '+ (helperWith(g,"tcell")?1:0) - conditionLess(g,"killerRangeLess");',
  },
  {
    queue: 'Q31',
    name: 'chemotherapy: the Neutrophil takes longer to come back',
    find: '  const wait = helperInBlood(g) ? NEUTROPHIL_REGEN_HELPED : NEUTROPHIL_REGEN;\n',
    replace:
      '  const wait = (helperInBlood(g) ? NEUTROPHIL_REGEN_HELPED : NEUTROPHIL_REGEN) * conditionTimes(g,"neutrophilWait");\n',
  },
  {
    queue: 'Q31',
    name: 'chemotherapy: the Neutrophil spent for longer',
    find: 'n.regenAt=g.turn+NEUTROPHIL_REGEN;',
    replace: 'n.regenAt=g.turn+NEUTROPHIL_REGEN*conditionTimes(g,"neutrophilWait");',
  },
  {
    queue: 'Q31',
    name: 'no memory forms: a vaccine will not take',
    find: '      if(g.memory[dz]) return err("You are already immune to that.");\n',
    replace:
      '      if(g.memory[dz]) return err("You are already immune to that.");\n      if(conditionHas(g,"noMemory")) return err("This body cannot form memory: a vaccine will not take.");\n',
  },
  {
    queue: 'Q31',
    name: 'no memory forms: a beaten disease is not remembered',
    find: 'by!=="antivenom" && g.memory &&',
    replace: 'by!=="antivenom" && !conditionHas(g,"noMemory") && g.memory &&',
  },
  {
    queue: 'Q31',
    name: 'no working spleen: a second copy on 1 to 4 on Hard',
    find: 'const triple=r<=3;',
    replace: 'const triple=r<=(g.organs.spleen&&g.organs.spleen.chronic?4:3);',
  },
  {
    queue: 'Q31',
    name: 'an organ a condition damaged never recovers',
    find: 'g.organList.forEach(o=>{ const org=g.organs[o];\n    const dirty=',
    replace:
      'g.organList.forEach(o=>{ const org=g.organs[o];\n    if(org.chronic) return;\n    const dirty=',
  },
  {
    queue: 'Q31',
    name: 'diabetes: organs recover more slowly',
    find: 'const healAfter=ORGANS[o].healAfter||HEAL_AFTER;',
    replace: 'const healAfter=(ORGANS[o].healAfter||HEAL_AFTER)*conditionTimes(g,"healSlower");',
  },
  {
    queue: 'Q31',
    name: 'diabetes: germs through the skin start further in',
    find: 'if(barrierBroken(g,c.lane)) iv.step=',
    replace: 'if(barrierBroken(g,c.lane)||conditionFurtherIn(g,c.lane)) iv.step=',
  },
  {
    queue: 'Q31',
    name: 'a weakened body starts with its conditions, and its opportunists dealt twice',
    find: '  if(pool && pool.mechanics && pool.mechanics.includes("newborn")){',
    replace:
      '  if(pool && pool.mechanics && pool.mechanics.includes("weakened")){\n    const ids=Object.keys(CONDITIONS.list); const n=1+Math.floor(Math.random()*Math.min(CONDITIONS.most,ids.length));\n    g.conditions=shuffle(ids).slice(0,n); const extra=[];\n    for(const k of g.conditions){ const c=CONDITIONS.list[k]; if(!c) continue;\n      g.apMax=Math.max(1,g.apMax-(c.apLess||0)); g.ap=Math.max(1,g.ap-(c.apLess||0));\n      const o=c.chronic?g.organs[c.chronic]:undefined; if(o){ o.hp=Math.max(1,o.max-1); o.chronic=true; }\n      for(const dz of c.opportunists){ const card=[...DECK_MASTER,...DECK_MORE].find(x=>x.dz===dz); if(card && pool.diseases.includes(dz)) extra.push({...card}); }\n      pushLog(g,`A weakened body: <b>${c.name}</b>. ${c.tell}`,"bad");\n    }\n    if(extra.length) g.deck=shuffle(g.deck.concat(extra));\n  }\n  if(pool && pool.mechanics && pool.mechanics.includes("newborn")){',
  },
  // Q32, THE FOOD AND WATER PACK: TWENTY CARDS, AND NO GAME CHANGES THAT IS NOT MADE OF IT
  // (Shantanu, 18 December 2026, filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md
  // section 66; docs/DEVIATIONS.md #32): twenty cards in DECK_MORE, each one of today's kinds by
  // one of today's ways in, dealt only when a game is handed a pool that names them. Three tables
  // in the original, as in the content.
  {
    queue: 'Q32',
    name: 'the twenty cards the food and water pack brings',
    find: '{dz:"Newborn eye infection",type:"bacteria",lane:"contact"},\n];\n',
    replace:
      '{dz:"Newborn eye infection",type:"bacteria",lane:"contact"},\n{dz:"Salmonella food poisoning",type:"bacteria",lane:"gut"},\n{dz:"Campylobacter",type:"bacteria",lane:"gut"},\n{dz:"Yersiniosis",type:"bacteria",lane:"gut"},\n{dz:"Seafood poisoning (Vibrio)",type:"bacteria",lane:"gut"},\n{dz:"C. difficile colitis",type:"bacteria",lane:"gut"},\n{dz:"Cryptosporidiosis",type:"hidden",lane:"gut"},\n{dz:"Cyclosporiasis",type:"hidden",lane:"gut"},\n{dz:"Adenovirus diarrhoea",type:"virus",lane:"gut"},\n{dz:"Astrovirus diarrhoea",type:"virus",lane:"gut"},\n{dz:"Pinworm",type:"worm",lane:"gut"},\n{dz:"Hydatid disease",type:"worm",lane:"gut"},\n{dz:"Sheep liver fluke",type:"worm",lane:"gut"},\n{dz:"Lung fluke",type:"worm",lane:"gut"},\n{dz:"Anisakiasis",type:"worm",lane:"gut"},\n{dz:"Strongyloidiasis",type:"worm",lane:"wound"},\n{dz:"Fish tapeworm",type:"worm",lane:"gut"},\n{dz:"Rat lungworm meningitis",type:"worm",lane:"gut"},\n{dz:"Brain-eating amoeba",type:"parasite",lane:"nose"},\n{dz:"Balantidiasis",type:"parasite",lane:"gut"},\n{dz:"Giant intestinal fluke",type:"worm",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q32',
    name: 'where the food and water cards head for',
    find: '"Newborn eye infection":["eyes"],\n};',
    replace:
      '"Newborn eye infection":["eyes"],\n"Salmonella food poisoning":["gut"],"Campylobacter":["gut"],"Yersiniosis":["gut"],"Seafood poisoning (Vibrio)":["gut"],"C. difficile colitis":["gut"],"Cryptosporidiosis":["gut"],"Cyclosporiasis":["gut"],"Adenovirus diarrhoea":["gut"],"Astrovirus diarrhoea":["gut"],"Pinworm":["gut"],"Hydatid disease":["liver","lungs"],"Sheep liver fluke":["liver"],"Lung fluke":["lungs"],"Anisakiasis":["gut"],"Strongyloidiasis":["gut","lungs"],"Fish tapeworm":["gut"],"Rat lungworm meningitis":["brain"],"Brain-eating amoeba":["brain"],"Balantidiasis":["gut"],"Giant intestinal fluke":["gut"],\n};',
  },
  {
    queue: 'Q32',
    name: "the food and water cards' antigen classes",
    find: '"Newborn eye infection":"EXB",\n};',
    replace:
      '"Newborn eye infection":"EXB",\n"Salmonella food poisoning":"ICB","Campylobacter":"EXB","Yersiniosis":"EXB","Seafood poisoning (Vibrio)":"EXB","C. difficile colitis":"EXB","Cryptosporidiosis":"EUK","Cyclosporiasis":"EUK","Adenovirus diarrhoea":"NAK","Astrovirus diarrhoea":"NAK","Pinworm":"EUK","Hydatid disease":"EUK","Sheep liver fluke":"EUK","Lung fluke":"EUK","Anisakiasis":"EUK","Strongyloidiasis":"EUK","Fish tapeworm":"EUK","Rat lungworm meningitis":"EUK","Brain-eating amoeba":"EUK","Balantidiasis":"EUK","Giant intestinal fluke":"EUK",\n};',
  },
  // Q33, THE TICKS AND MOSQUITOES PACK: TWENTY CARDS BY A BITE, AND NO GAME CHANGES THAT IS NOT MADE
  // OF IT (Shantanu, 18 December 2026, filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md
  // section 67; docs/DEVIATIONS.md #33). Three tables in the original, as in the content.
  {
    queue: 'Q33',
    name: 'the twenty cards the ticks and mosquitoes pack brings',
    find: '{dz:"Giant intestinal fluke",type:"worm",lane:"gut"},\n];\n',
    replace:
      '{dz:"Giant intestinal fluke",type:"worm",lane:"gut"},\n{dz:"Rocky Mountain spotted fever",type:"bacteria",lane:"bite"},\n{dz:"Indian tick typhus",type:"bacteria",lane:"bite"},\n{dz:"Ehrlichiosis",type:"bacteria",lane:"bite"},\n{dz:"Anaplasmosis",type:"bacteria",lane:"bite"},\n{dz:"Babesiosis",type:"hidden",lane:"bite"},\n{dz:"Tick-borne encephalitis",type:"virus",lane:"bite"},\n{dz:"Tick-borne relapsing fever",type:"bacteria",lane:"bite"},\n{dz:"Tularemia",type:"bacteria",lane:"bite"},\n{dz:"Powassan virus disease",type:"virus",lane:"bite"},\n{dz:"Eastern equine encephalitis",type:"virus",lane:"bite"},\n{dz:"St. Louis encephalitis",type:"virus",lane:"bite"},\n{dz:"La Crosse encephalitis",type:"virus",lane:"bite"},\n{dz:"Ross River fever",type:"virus",lane:"bite"},\n{dz:"Mayaro fever",type:"virus",lane:"bite"},\n{dz:"Cutaneous leishmaniasis",type:"parasite",lane:"bite"},\n{dz:"Sandfly fever",type:"virus",lane:"bite"},\n{dz:"Murine typhus",type:"bacteria",lane:"bite"},\n{dz:"Trench fever",type:"bacteria",lane:"bite"},\n{dz:"Loiasis",type:"worm",lane:"bite"},\n{dz:"Oropouche fever",type:"virus",lane:"bite"},\n];\n',
  },
  {
    queue: 'Q33',
    name: 'where the ticks and mosquitoes cards head for',
    find: '"Giant intestinal fluke":["gut"],\n};',
    replace:
      '"Giant intestinal fluke":["gut"],\n"Rocky Mountain spotted fever":["skin","brain"],"Indian tick typhus":["skin","liver"],"Ehrlichiosis":["marrow","liver"],"Anaplasmosis":["marrow","spleen"],"Babesiosis":["spleen","kidneys"],"Tick-borne encephalitis":["brain"],"Tick-borne relapsing fever":["brain","spleen"],"Tularemia":["skin","lungs"],"Powassan virus disease":["brain"],"Eastern equine encephalitis":["brain"],"St. Louis encephalitis":["brain"],"La Crosse encephalitis":["brain"],"Ross River fever":["bones"],"Mayaro fever":["bones"],"Cutaneous leishmaniasis":["skin"],"Sandfly fever":["brain"],"Murine typhus":["brain","liver"],"Trench fever":["bones","heart"],"Loiasis":["eyes","skin"],"Oropouche fever":["brain"],\n};',
  },
  {
    queue: 'Q33',
    name: "the ticks and mosquitoes cards' antigen classes",
    find: '"Giant intestinal fluke":"EUK",\n};',
    replace:
      '"Giant intestinal fluke":"EUK",\n"Rocky Mountain spotted fever":"ICB","Indian tick typhus":"ICB","Ehrlichiosis":"ICB","Anaplasmosis":"ICB","Babesiosis":"EUK","Tick-borne encephalitis":"ENV","Tick-borne relapsing fever":"EXB","Tularemia":"ICB","Powassan virus disease":"ENV","Eastern equine encephalitis":"ENV","St. Louis encephalitis":"ENV","La Crosse encephalitis":"ENV","Ross River fever":"ENV","Mayaro fever":"ENV","Cutaneous leishmaniasis":"EUK","Sandfly fever":"ENV","Murine typhus":"ICB","Trench fever":"ICB","Loiasis":"EUK","Oropouche fever":"ENV",\n};',
  },
  // Q34, THE BREATHING PACK: TWENTY CARDS BREATHED IN, AND NO GAME CHANGES THAT IS NOT MADE OF IT (Shantanu, 18 December 2026,
  // filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md section 68; docs/DEVIATIONS.md
  // #34). Three tables in the original, as in the content.
  {
    queue: 'Q34',
    name: 'the twenty cards the breathing pack brings',
    find: '{dz:"Oropouche fever",type:"virus",lane:"bite"},\n];\n',
    replace:
      '{dz:"Oropouche fever",type:"virus",lane:"bite"},\n{dz:"Croup",type:"virus",lane:"nose"},\n{dz:"Bird flu (H5N1)",type:"virus",lane:"nose"},\n{dz:"SARS",type:"virus",lane:"nose"},\n{dz:"Hantavirus pulmonary syndrome",type:"virus",lane:"nose"},\n{dz:"Psittacosis",type:"bacteria",lane:"nose"},\n{dz:"Hib disease",type:"bacteria",lane:"nose"},\n{dz:"Valley fever",type:"fungus",lane:"nose"},\n{dz:"Blastomycosis",type:"fungus",lane:"nose"},\n{dz:"Enterovirus D68",type:"virus",lane:"nose"},\n{dz:"Scarlet fever",type:"bacteria",lane:"nose"},\n{dz:"Glanders",type:"bacteria",lane:"nose"},\n{dz:"Lymphocytic choriomeningitis",type:"virus",lane:"nose"},\n{dz:"Roseola",type:"virus",lane:"nose"},\n{dz:"Hendra virus",type:"virus",lane:"nose"},\n{dz:"Paracoccidioidomycosis",type:"fungus",lane:"nose"},\n{dz:"Pontiac fever",type:"bacteria",lane:"nose"},\n{dz:"Adenovirus pneumonia",type:"virus",lane:"nose"},\n{dz:"Parechovirus infection",type:"virus",lane:"nose"},\n{dz:"Meningococcal septicaemia",type:"bacteria",lane:"nose"},\n{dz:"C. pneumoniae infection",type:"bacteria",lane:"nose"},\n];\n',
  },
  {
    queue: 'Q34',
    name: 'where the breathing cards head for',
    find: '"Oropouche fever":["brain"],\n};',
    replace:
      '"Oropouche fever":["brain"],\n"Croup":["lungs"],"Bird flu (H5N1)":["lungs"],"SARS":["lungs"],"Hantavirus pulmonary syndrome":["lungs","heart"],"Psittacosis":["lungs"],"Hib disease":["brain","lungs"],"Valley fever":["lungs"],"Blastomycosis":["lungs","skin"],"Enterovirus D68":["lungs","brain"],"Scarlet fever":["skin","heart"],"Glanders":["lungs","skin"],"Lymphocytic choriomeningitis":["brain"],"Roseola":["skin","brain"],"Hendra virus":["lungs","brain"],"Paracoccidioidomycosis":["lungs","skin"],"Pontiac fever":["lungs"],"Adenovirus pneumonia":["lungs","eyes"],"Parechovirus infection":["brain"],"Meningococcal septicaemia":["heart","kidneys","skin"],"C. pneumoniae infection":["lungs"],\n};',
  },
  {
    queue: 'Q34',
    name: "the breathing cards' antigen classes",
    find: '"Oropouche fever":"ENV",\n};',
    replace:
      '"Oropouche fever":"ENV",\n"Croup":"ENV","Bird flu (H5N1)":"ENV","SARS":"ENV","Hantavirus pulmonary syndrome":"ENV","Psittacosis":"ICB","Hib disease":"EXB","Valley fever":"EUK","Blastomycosis":"EUK","Enterovirus D68":"NAK","Scarlet fever":"EXB","Glanders":"ICB","Lymphocytic choriomeningitis":"ENV","Roseola":"ENV","Hendra virus":"ENV","Paracoccidioidomycosis":"EUK","Pontiac fever":"ICB","Adenovirus pneumonia":"NAK","Parechovirus infection":"NAK","Meningococcal septicaemia":"EXB","C. pneumoniae infection":"ICB",\n};',
  },
  // Q35, THE SKIN AND TOUCH PACK: TWENTY CARDS BY A TOUCH OR A WOUND, AND NO GAME CHANGES THAT IS NOT MADE OF IT (Shantanu, 18 December 2026,
  // filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md section 69; docs/DEVIATIONS.md
  // #35). Three tables in the original, as in the content.
  {
    queue: 'Q35',
    name: 'the twenty cards the skin and touch pack brings',
    find: '{dz:"C. pneumoniae infection",type:"bacteria",lane:"nose"},\n];\n',
    replace:
      '{dz:"C. pneumoniae infection",type:"bacteria",lane:"nose"},\n{dz:"Mpox",type:"virus",lane:"contact"},\n{dz:"Sporotrichosis",type:"fungus",lane:"wound"},\n{dz:"Chromoblastomycosis",type:"fungus",lane:"wound"},\n{dz:"Yaws",type:"bacteria",lane:"contact"},\n{dz:"Buruli ulcer",type:"bacteria",lane:"wound"},\n{dz:"Erysipelas",type:"bacteria",lane:"wound"},\n{dz:"Necrotising fasciitis",type:"bacteria",lane:"wound"},\n{dz:"Staphylococcal scalded skin syndrome",type:"bacteria",lane:"contact"},\n{dz:"Orf",type:"virus",lane:"contact"},\n{dz:"Common warts",type:"virus",lane:"contact"},\n{dz:"Herpetic whitlow",type:"virus",lane:"contact"},\n{dz:"Cat-scratch disease",type:"bacteria",lane:"wound"},\n{dz:"Rat-bite fever",type:"bacteria",lane:"wound"},\n{dz:"Erysipeloid",type:"bacteria",lane:"wound"},\n{dz:"Fish tank granuloma",type:"bacteria",lane:"wound"},\n{dz:"Cutaneous larva migrans",type:"worm",lane:"contact"},\n{dz:"Hot tub folliculitis",type:"bacteria",lane:"contact"},\n{dz:"Vibrio wound infection",type:"bacteria",lane:"wound"},\n{dz:"Toxic shock syndrome",type:"bacteria",lane:"contact"},\n{dz:"Pasteurella bite infection",type:"bacteria",lane:"wound"},\n];\n',
  },
  {
    queue: 'Q35',
    name: 'where the skin and touch cards head for',
    find: '"C. pneumoniae infection":["lungs"],\n};',
    replace:
      '"C. pneumoniae infection":["lungs"],\n"Mpox":["skin"],"Sporotrichosis":["skin"],"Chromoblastomycosis":["skin"],"Yaws":["skin","bones"],"Buruli ulcer":["skin"],"Erysipelas":["skin"],"Necrotising fasciitis":["skin","heart"],"Staphylococcal scalded skin syndrome":["skin"],"Orf":["skin"],"Common warts":["skin"],"Herpetic whitlow":["skin"],"Cat-scratch disease":["skin"],"Rat-bite fever":["skin","bones"],"Erysipeloid":["skin"],"Fish tank granuloma":["skin"],"Cutaneous larva migrans":["skin"],"Hot tub folliculitis":["skin"],"Vibrio wound infection":["skin","heart"],"Toxic shock syndrome":["heart","kidneys","skin"],"Pasteurella bite infection":["skin","bones"],\n};',
  },
  {
    queue: 'Q35',
    name: "the skin and touch cards' antigen classes",
    find: '"C. pneumoniae infection":"ICB",\n};',
    replace:
      '"C. pneumoniae infection":"ICB",\n"Mpox":"ENV","Sporotrichosis":"EUK","Chromoblastomycosis":"EUK","Yaws":"EXB","Buruli ulcer":"EXB","Erysipelas":"EXB","Necrotising fasciitis":"EXB","Staphylococcal scalded skin syndrome":"EXB","Orf":"ENV","Common warts":"NAK","Herpetic whitlow":"ENV","Cat-scratch disease":"ICB","Rat-bite fever":"EXB","Erysipeloid":"EXB","Fish tank granuloma":"ICB","Cutaneous larva migrans":"EUK","Hot tub folliculitis":"EXB","Vibrio wound infection":"EXB","Toxic shock syndrome":"EXB","Pasteurella bite infection":"EXB",\n};',
  },
  // Q36, THE HAEMORRHAGIC FEVERS PACK: NINETEEN CARDS, AND NO GAME CHANGES THAT IS NOT MADE OF IT (Shantanu, 18 December 2026,
  // filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md section 70; docs/DEVIATIONS.md
  // #36). Three tables in the original, as in the content.
  {
    queue: 'Q36',
    name: 'the nineteen cards the haemorrhagic fevers pack brings',
    find: '{dz:"Pasteurella bite infection",type:"bacteria",lane:"wound"},\n];\n',
    replace:
      '{dz:"Pasteurella bite infection",type:"bacteria",lane:"wound"},\n{dz:"Lassa fever",type:"virus",lane:"contact"},\n{dz:"Marburg virus disease",type:"virus",lane:"contact"},\n{dz:"Crimean-Congo haemorrhagic fever",type:"virus",lane:"bite"},\n{dz:"Rift Valley fever",type:"virus",lane:"bite"},\n{dz:"Haemorrhagic fever with renal syndrome",type:"virus",lane:"nose"},\n{dz:"Nephropathia epidemica",type:"virus",lane:"nose"},\n{dz:"Seoul virus infection",type:"virus",lane:"nose"},\n{dz:"Omsk haemorrhagic fever",type:"virus",lane:"bite"},\n{dz:"Alkhurma haemorrhagic fever",type:"virus",lane:"bite"},\n{dz:"Argentine haemorrhagic fever",type:"virus",lane:"nose"},\n{dz:"Bolivian haemorrhagic fever",type:"virus",lane:"nose"},\n{dz:"Venezuelan haemorrhagic fever",type:"virus",lane:"nose"},\n{dz:"Brazilian haemorrhagic fever",type:"virus",lane:"nose"},\n{dz:"Chapare haemorrhagic fever",type:"virus",lane:"contact"},\n{dz:"Lujo haemorrhagic fever",type:"virus",lane:"contact"},\n{dz:"Severe fever with thrombocytopenia syndrome",type:"virus",lane:"bite"},\n{dz:"Sudan virus disease",type:"virus",lane:"contact"},\n{dz:"Bundibugyo virus disease",type:"virus",lane:"contact"},\n{dz:"Taï Forest virus disease",type:"virus",lane:"contact"},\n];\n',
  },
  {
    queue: 'Q36',
    name: 'where the haemorrhagic fever cards head for',
    find: '"Pasteurella bite infection":["skin","bones"],\n};',
    replace:
      '"Pasteurella bite infection":["skin","bones"],\n"Lassa fever":["liver","kidneys"],"Marburg virus disease":["liver","spleen"],"Crimean-Congo haemorrhagic fever":["liver"],"Rift Valley fever":["liver","eyes","brain"],"Haemorrhagic fever with renal syndrome":["kidneys"],"Nephropathia epidemica":["kidneys"],"Seoul virus infection":["kidneys","liver"],"Omsk haemorrhagic fever":["lungs","brain"],"Alkhurma haemorrhagic fever":["liver","brain"],"Argentine haemorrhagic fever":["liver","brain"],"Bolivian haemorrhagic fever":["liver","brain"],"Venezuelan haemorrhagic fever":["liver"],"Brazilian haemorrhagic fever":["liver"],"Chapare haemorrhagic fever":["liver","brain"],"Lujo haemorrhagic fever":["liver"],"Severe fever with thrombocytopenia syndrome":["marrow","liver"],"Sudan virus disease":["liver","spleen"],"Bundibugyo virus disease":["liver","spleen"],"Taï Forest virus disease":["liver"],\n};',
  },
  {
    queue: 'Q36',
    name: "the haemorrhagic fever cards' antigen classes",
    find: '"Pasteurella bite infection":"EXB",\n};',
    replace:
      '"Pasteurella bite infection":"EXB",\n"Lassa fever":"ENV","Marburg virus disease":"ENV","Crimean-Congo haemorrhagic fever":"ENV","Rift Valley fever":"ENV","Haemorrhagic fever with renal syndrome":"ENV","Nephropathia epidemica":"ENV","Seoul virus infection":"ENV","Omsk haemorrhagic fever":"ENV","Alkhurma haemorrhagic fever":"ENV","Argentine haemorrhagic fever":"ENV","Bolivian haemorrhagic fever":"ENV","Venezuelan haemorrhagic fever":"ENV","Brazilian haemorrhagic fever":"ENV","Chapare haemorrhagic fever":"ENV","Lujo haemorrhagic fever":"ENV","Severe fever with thrombocytopenia syndrome":"ENV","Sudan virus disease":"ENV","Bundibugyo virus disease":"ENV","Taï Forest virus disease":"ENV",\n};',
  },
  // Q37, THE SEXUAL AND URINARY PACK: FIFTEEN CARDS, AND NO GAME CHANGES THAT IS NOT MADE OF IT (Shantanu, 18 December 2026,
  // filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md section 71; docs/DEVIATIONS.md
  // #37). Three tables in the original, as in the content.
  {
    queue: 'Q37',
    name: 'the fifteen cards the sexual and urinary pack brings',
    find: '{dz:"Taï Forest virus disease",type:"virus",lane:"contact"},\n];\n',
    replace:
      '{dz:"Taï Forest virus disease",type:"virus",lane:"contact"},\n{dz:"Chancroid",type:"bacteria",lane:"contact"},\n{dz:"Lymphogranuloma venereum",type:"bacteria",lane:"contact"},\n{dz:"Donovanosis",type:"bacteria",lane:"contact"},\n{dz:"Mycoplasma genitalium infection",type:"bacteria",lane:"contact"},\n{dz:"Bacterial vaginosis",type:"bacteria",lane:"contact"},\n{dz:"Genital thrush",type:"fungus",lane:"contact"},\n{dz:"Genital warts",type:"virus",lane:"contact"},\n{dz:"Pubic lice",type:"parasite",lane:"contact"},\n{dz:"HTLV-1 infection",type:"hidden",lane:"contact"},\n{dz:"Urogenital schistosomiasis",type:"worm",lane:"wound"},\n{dz:"Urinary infection (Staph saprophyticus)",type:"bacteria",lane:"contact"},\n{dz:"Urinary infection (Proteus)",type:"bacteria",lane:"gut"},\n{dz:"Genitourinary tuberculosis",type:"bacteria",lane:"nose"},\n{dz:"Puerperal fever",type:"bacteria",lane:"wound"},\n{dz:"Haemorrhagic cystitis (adenovirus)",type:"virus",lane:"nose"},\n];\n',
  },
  {
    queue: 'Q37',
    name: 'where the sexual and urinary cards head for',
    find: '"Taï Forest virus disease":["liver"],\n};',
    replace:
      '"Taï Forest virus disease":["liver"],\n"Chancroid":["tract"],"Lymphogranuloma venereum":["tract"],"Donovanosis":["tract","skin"],"Mycoplasma genitalium infection":["tract"],"Bacterial vaginosis":["tract"],"Genital thrush":["tract"],"Genital warts":["tract","skin"],"Pubic lice":["skin"],"HTLV-1 infection":["marrow","brain"],"Urogenital schistosomiasis":["tract","kidneys"],"Urinary infection (Staph saprophyticus)":["tract"],"Urinary infection (Proteus)":["tract","kidneys"],"Genitourinary tuberculosis":["tract","kidneys"],"Puerperal fever":["tract"],"Haemorrhagic cystitis (adenovirus)":["tract"],\n};',
  },
  {
    queue: 'Q37',
    name: "the sexual and urinary cards' antigen classes",
    find: '"Taï Forest virus disease":"ENV",\n};',
    replace:
      '"Taï Forest virus disease":"ENV",\n"Chancroid":"EXB","Lymphogranuloma venereum":"ICB","Donovanosis":"ICB","Mycoplasma genitalium infection":"EXB","Bacterial vaginosis":"EXB","Genital thrush":"EUK","Genital warts":"NAK","Pubic lice":"EUK","HTLV-1 infection":"ENV","Urogenital schistosomiasis":"EUK","Urinary infection (Staph saprophyticus)":"EXB","Urinary infection (Proteus)":"EXB","Genitourinary tuberculosis":"ICB","Puerperal fever":"EXB","Haemorrhagic cystitis (adenovirus)":"NAK",\n};',
  },
  // Q38, THE LOCKED HOSPITAL PACK: FIFTEEN OPPORTUNISTS, DEALT ONLY TO A WEAKENED BODY, AND NO GAME CHANGES THAT IS NOT MADE OF IT (Shantanu, 18 December 2026,
  // filling the deck: "agree with all (for now)"; docs/LOOK_PLAN.md section 72; docs/DEVIATIONS.md
  // #38). Three tables in the original, as in the content.
  {
    queue: 'Q38',
    name: 'the fifteen cards the hospital pack brings',
    find: '{dz:"Haemorrhagic cystitis (adenovirus)",type:"virus",lane:"nose"},\n];\n',
    replace:
      '{dz:"Haemorrhagic cystitis (adenovirus)",type:"virus",lane:"nose"},\n{dz:"Pseudomonas pneumonia",type:"bacteria",lane:"nose"},\n{dz:"Acinetobacter infection",type:"bacteria",lane:"wound"},\n{dz:"Candida auris infection",type:"fungus",lane:"contact"},\n{dz:"Fusariosis",type:"fungus",lane:"wound"},\n{dz:"Talaromycosis",type:"fungus",lane:"nose"},\n{dz:"Mycobacterium avium complex",type:"bacteria",lane:"gut"},\n{dz:"Progressive multifocal leukoencephalopathy",type:"hidden",lane:"gut"},\n{dz:"BK virus nephropathy",type:"hidden",lane:"nose"},\n{dz:"Kaposi sarcoma",type:"hidden",lane:"contact"},\n{dz:"CMV retinitis",type:"hidden",lane:"blood"},\n{dz:"Cystoisosporiasis",type:"hidden",lane:"gut"},\n{dz:"Microsporidiosis",type:"hidden",lane:"gut"},\n{dz:"Nocardiosis",type:"bacteria",lane:"nose"},\n{dz:"Bacillary angiomatosis",type:"bacteria",lane:"wound"},\n{dz:"Mycobacterium abscessus infection",type:"bacteria",lane:"wound"},\n];\n',
  },
  {
    queue: 'Q38',
    name: 'where the hospital cards head for',
    find: '"Haemorrhagic cystitis (adenovirus)":["tract"],\n};',
    replace:
      '"Haemorrhagic cystitis (adenovirus)":["tract"],\n"Pseudomonas pneumonia":["lungs"],"Acinetobacter infection":["lungs","skin"],"Candida auris infection":"any","Fusariosis":["skin","lungs"],"Talaromycosis":["lungs","skin","liver"],"Mycobacterium avium complex":["marrow","liver","lungs"],"Progressive multifocal leukoencephalopathy":["brain"],"BK virus nephropathy":["kidneys","tract"],"Kaposi sarcoma":["skin","gut","lungs"],"CMV retinitis":["eyes"],"Cystoisosporiasis":["gut"],"Microsporidiosis":["gut","eyes"],"Nocardiosis":["lungs","brain"],"Bacillary angiomatosis":["skin","liver"],"Mycobacterium abscessus infection":["skin","lungs"],\n};',
  },
  {
    queue: 'Q38',
    name: "the hospital cards' antigen classes",
    find: '"Haemorrhagic cystitis (adenovirus)":"NAK",\n};',
    replace:
      '"Haemorrhagic cystitis (adenovirus)":"NAK",\n"Pseudomonas pneumonia":"EXB","Acinetobacter infection":"EXB","Candida auris infection":"EUK","Fusariosis":"EUK","Talaromycosis":"EUK","Mycobacterium avium complex":"ICB","Progressive multifocal leukoencephalopathy":"NAK","BK virus nephropathy":"NAK","Kaposi sarcoma":"ENV","CMV retinitis":"ENV","Cystoisosporiasis":"EUK","Microsporidiosis":"EUK","Nocardiosis":"ICB","Bacillary angiomatosis":"ICB","Mycobacterium abscessus infection":"ICB",\n};',
  },
  {
    queue: 'Q38',
    name: 'chemotherapy deals the hospital pack’s fungi and Pseudomonas a second time',
    find: '"opportunists":["Aspergillosis","Candida"]}',
    replace:
      '"opportunists":["Aspergillosis","Candida","Fusariosis","Candida auris infection","Pseudomonas pneumonia"]}',
  },
  {
    queue: 'Q38',
    name: 'advanced HIV deals the hospital pack’s AIDS-defining infections a second time',
    find: '"Cytomegalovirus","Tuberculosis"]},"transplant"',
    replace:
      '"Cytomegalovirus","Tuberculosis","Talaromycosis","Mycobacterium avium complex","Progressive multifocal leukoencephalopathy","Kaposi sarcoma","CMV retinitis","Cystoisosporiasis","Microsporidiosis","Bacillary angiomatosis"]},"transplant"',
  },
  {
    queue: 'Q38',
    name: 'transplant medicines deal BK virus, Nocardia and JC virus a second time',
    find: '"opportunists":["Cytomegalovirus","Aspergillosis"]}',
    replace:
      '"opportunists":["Cytomegalovirus","Aspergillosis","BK virus nephropathy","Nocardiosis","Progressive multifocal leukoencephalopathy"]}',
  },
  // Q39, ACQUIRED CONDITIONS (Shantanu, 19 December 2026; docs/LOOK_PLAN.md section 74;
  // docs/DEVIATIONS.md #39): in a game whose pool brings the mechanic acquired, what is in play can
  // weaken the body for good. Uncontrolled HIV, in the body as four spreads in a row begin, becomes
  // advanced HIV; measles that reaches an organ also wipes out half the diseases the body
  // remembered; a Spleen that fails does not end the game and leaves the body without one. None of
  // it changes a game without the mechanic.
  {
    queue: 'Q39',
    name: 'what the body picks up during a game, and when',
    find: 'const CONDITIONS={"most":2,',
    replace:
      'const ACQUIRED={"hivAfter":4,"hiv":"hiv","measlesForgets":0.5,"spleen":"noSpleen"};\nconst CONDITIONS={"most":2,',
  },
  {
    queue: 'Q39',
    name: 'a failed Spleen is not a fallen body, and the conditions the body picks up',
    find: 'function hivActive(g){ if(conditionHas(g,"noHelper")) return true;',
    replace:
      'function organFallen(g,o){ if(!g.organs[o] || g.organs[o].hp>0) return false; return !(g.acquired && CONDITIONS.list[ACQUIRED.spleen] && CONDITIONS.list[ACQUIRED.spleen].chronic===o); }\nfunction forgetForMeasles(g){ const known=Object.keys(g.memory).filter(dz=>g.memory[dz]); if(!known.length) return;\n  const n=Math.ceil(known.length*ACQUIRED.measlesForgets); const gone=shuffle(known).slice(0,n);\n  gone.forEach(dz=>{ delete g.memory[dz]; });\n  pushLog(g,`<b>Measles</b> wiped out part of your immune memory: the body no longer remembers ${gone.join(", ")}.`,"bad"); }\nfunction acquire(g,k){ const c=CONDITIONS.list[k]; if(!c || !g.acquired || (g.conditions||[]).includes(k)) return;\n  g.conditions=(g.conditions||[]).concat(k); const o=c.chronic?g.organs[c.chronic]:undefined; if(o) o.chronic=true;\n  const cards=[...DECK_MASTER,...DECK_MORE]; const extra=[];\n  for(const dz of (g.acquired.deals[k]||[])){ const card=cards.find(x=>x.dz===dz); if(card) extra.push({...card}); }\n  if(extra.length) g.deck=shuffle(g.deck.concat(extra));\n  pushLog(g,`The body has picked up a long-term condition: <b>${c.name}</b>. ${c.tell}`,"bad"); }\nfunction acquireConditions(g,hivIn){ const a=g.acquired; if(!a) return;\n  if(!(g.conditions||[]).includes(ACQUIRED.hiv)){ a.hivTurns=hivIn?a.hivTurns+1:0; if(a.hivTurns>=ACQUIRED.hivAfter) acquire(g,ACQUIRED.hiv); }\n  const spleen=CONDITIONS.list[ACQUIRED.spleen] && CONDITIONS.list[ACQUIRED.spleen].chronic;\n  if(spleen && g.organs[spleen] && g.organs[spleen].hp<=0) acquire(g,ACQUIRED.spleen); }\nfunction hivActive(g){ if(conditionHas(g,"noHelper")) return true;',
  },
  {
    queue: 'Q39',
    name: 'a game that brings acquired conditions keeps what each would deal',
    find: '  if(pool && pool.mechanics && pool.mechanics.includes("weakened")){',
    replace:
      '  if(pool && pool.mechanics && pool.mechanics.includes("acquired")){ const deals={};\n    for(const k of [ACQUIRED.hiv,ACQUIRED.spleen]) deals[k]=((CONDITIONS.list[k]&&CONDITIONS.list[k].opportunists)||[]).filter(dz=>pool.diseases.includes(dz));\n    g.acquired={hivTurns:0,deals}; }\n  if(pool && pool.mechanics && pool.mechanics.includes("weakened")){',
  },
  {
    queue: 'Q39',
    name: 'uncontrolled HIV is counted as the spread begins',
    find: '\n  // 0) COMPLEMENT',
    replace:
      '\n  const hivIn=!!g.acquired && g.invaders.some(iv=>iv.killsHelper && iv.zone!=="route");\n  // 0) COMPLEMENT',
  },
  {
    queue: 'Q39',
    name: 'measles wipes out part of the memory',
    find: 'This really happens.`,"bad");\n    }\n',
    replace:
      'This really happens.`,"bad");\n    }\n    if(iv.amnesia && g.acquired) forgetForMeasles(g);\n',
  },
  {
    queue: 'Q39',
    name: 'own flora goes on with a failed Spleen',
    find: '!g.organList.some(o=>g.organs[o].hp<=0)){',
    replace: '!g.organList.some(o=>organFallen(g,o))){',
  },
  {
    queue: 'Q39',
    name: 'the body picks up its conditions before the loss is read, and a failed Spleen is no loss',
    find: '  const failed=g.organList.find(o=>g.organs[o].hp<=0);',
    replace:
      '  if(g.acquired) acquireConditions(g,hivIn);\n  const failed=g.organList.find(o=>organFallen(g,o));',
  },
  // Q40, THE RARE PACK: THIRTY-THREE CARDS THAT NEED NO NEW PART OF THE BODY, AND NO GAME CHANGES THAT IS NOT MADE OF IT
  // (Shantanu, 19 December 2026: "we should do the 75 now"; docs/LOOK_PLAN.md section 75;
  // docs/DEVIATIONS.md #40). Three tables in the original, as in the content.
  {
    queue: 'Q40',
    name: 'the cards the rare pack brings',
    find: '{dz:"Mycobacterium abscessus infection",type:"bacteria",lane:"wound"},\n];\n',
    replace:
      '{dz:"Mycobacterium abscessus infection",type:"bacteria",lane:"wound"},\n{dz:"Oroya fever",type:"bacteria",lane:"bite"},\n{dz:"Borrelia miyamotoi disease",type:"bacteria",lane:"bite"},\n{dz:"Louse-borne relapsing fever",type:"bacteria",lane:"bite"},\n{dz:"Sennetsu fever",type:"bacteria",lane:"gut"},\n{dz:"Capnocytophaga infection",type:"bacteria",lane:"wound"},\n{dz:"Chromobacterium infection",type:"bacteria",lane:"wound"},\n{dz:"Cronobacter infection",type:"bacteria",lane:"gut"},\n{dz:"Aeromonas infection",type:"bacteria",lane:"gut"},\n{dz:"Strep zooepidemicus infection",type:"bacteria",lane:"gut"},\n{dz:"African tick-bite fever",type:"bacteria",lane:"bite"},\n{dz:"Balamuthia encephalitis",type:"parasite",lane:"wound"},\n{dz:"Banna virus encephalitis",type:"virus",lane:"bite"},\n{dz:"Borna disease virus encephalitis",type:"virus",lane:"contact"},\n{dz:"Bourbon virus disease",type:"virus",lane:"bite"},\n{dz:"Bunyamwera fever",type:"virus",lane:"bite"},\n{dz:"Colorado tick fever",type:"virus",lane:"bite"},\n{dz:"Coxsackie B virus infection",type:"virus",lane:"gut"},\n{dz:"Heartland virus disease",type:"virus",lane:"bite"},\n{dz:"Herpes B virus encephalitis",type:"hidden",lane:"wound"},\n{dz:"Human bocavirus infection",type:"virus",lane:"nose"},\n{dz:"Louping ill",type:"virus",lane:"bite"},\n{dz:"Murray Valley encephalitis",type:"virus",lane:"bite"},\n{dz:"Sapovirus diarrhoea",type:"virus",lane:"gut"},\n{dz:"Usutu virus infection",type:"virus",lane:"bite"},\n{dz:"Venezuelan equine encephalitis",type:"virus",lane:"bite"},\n{dz:"Western equine encephalitis",type:"virus",lane:"bite"},\n{dz:"Alveolar echinococcosis",type:"worm",lane:"gut"},\n{dz:"Coenurosis",type:"worm",lane:"gut"},\n{dz:"Dirofilariasis",type:"worm",lane:"bite"},\n{dz:"Giant kidney worm infection",type:"worm",lane:"gut"},\n{dz:"Hepatic capillariasis",type:"worm",lane:"gut"},\n{dz:"Lancet liver fluke",type:"worm",lane:"gut"},\n{dz:"Opisthorchiasis",type:"worm",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q40',
    name: 'where the rare pack cards head for',
    find: '"Mycobacterium abscessus infection":["skin","lungs"],\n};',
    replace:
      '"Mycobacterium abscessus infection":["skin","lungs"],\n"Oroya fever":["marrow","skin"],"Borrelia miyamotoi disease":["spleen","brain"],"Louse-borne relapsing fever":["spleen","liver","brain"],"Sennetsu fever":["marrow"],"Capnocytophaga infection":["heart","brain"],"Chromobacterium infection":["liver","lungs"],"Cronobacter infection":["brain"],"Aeromonas infection":["gut"],"Strep zooepidemicus infection":["brain","heart"],"African tick-bite fever":["skin"],"Balamuthia encephalitis":["brain","skin"],"Banna virus encephalitis":["brain"],"Borna disease virus encephalitis":["brain"],"Bourbon virus disease":["marrow"],"Bunyamwera fever":["brain"],"Colorado tick fever":["marrow","brain"],"Coxsackie B virus infection":["heart","brain"],"Heartland virus disease":["marrow","liver"],"Herpes B virus encephalitis":["brain"],"Human bocavirus infection":["lungs"],"Louping ill":["brain"],"Murray Valley encephalitis":["brain"],"Sapovirus diarrhoea":["gut"],"Usutu virus infection":["brain"],"Venezuelan equine encephalitis":["brain"],"Western equine encephalitis":["brain"],"Alveolar echinococcosis":["liver"],"Coenurosis":["brain","eyes"],"Dirofilariasis":["lungs","skin","eyes"],"Giant kidney worm infection":["kidneys"],"Hepatic capillariasis":["liver"],"Lancet liver fluke":["liver"],"Opisthorchiasis":["liver"],\n};',
  },
  {
    queue: 'Q40',
    name: "the rare pack cards' antigen classes",
    find: '"Mycobacterium abscessus infection":"ICB",\n};',
    replace:
      '"Mycobacterium abscessus infection":"ICB",\n"Oroya fever":"ICB","Borrelia miyamotoi disease":"EXB","Louse-borne relapsing fever":"EXB","Sennetsu fever":"ICB","Capnocytophaga infection":"EXB","Chromobacterium infection":"EXB","Cronobacter infection":"EXB","Aeromonas infection":"EXB","Strep zooepidemicus infection":"EXB","African tick-bite fever":"ICB","Balamuthia encephalitis":"EUK","Banna virus encephalitis":"NAK","Borna disease virus encephalitis":"ENV","Bourbon virus disease":"ENV","Bunyamwera fever":"ENV","Colorado tick fever":"NAK","Coxsackie B virus infection":"NAK","Heartland virus disease":"ENV","Herpes B virus encephalitis":"ENV","Human bocavirus infection":"NAK","Louping ill":"ENV","Murray Valley encephalitis":"ENV","Sapovirus diarrhoea":"NAK","Usutu virus infection":"ENV","Venezuelan equine encephalitis":"ENV","Western equine encephalitis":"ENV","Alveolar echinococcosis":"EUK","Coenurosis":"EUK","Dirofilariasis":"EUK","Giant kidney worm infection":"EUK","Hepatic capillariasis":"EUK","Lancet liver fluke":"EUK","Opisthorchiasis":"EUK",\n};',
  },
  // Q41, THE LOCKED OPPORTUNISTS PACK: TEN MORE OPPORTUNISTS, DEALT ONLY TO A WEAKENED BODY
  // (Shantanu, 19 December 2026; docs/LOOK_PLAN.md section 76; docs/DEVIATIONS.md #41). Three
  // tables in the original, as in the content.
  {
    queue: 'Q41',
    name: 'the cards the opportunists pack brings',
    find: '{dz:"Opisthorchiasis",type:"worm",lane:"gut"},\n];\n',
    replace:
      '{dz:"Opisthorchiasis",type:"worm",lane:"gut"},\n{dz:"Stenotrophomonas infection",type:"bacteria",lane:"blood"},\n{dz:"Serratia infection",type:"bacteria",lane:"blood"},\n{dz:"Enterobacter infection",type:"bacteria",lane:"blood"},\n{dz:"Burkholderia cepacia infection",type:"bacteria",lane:"nose"},\n{dz:"Rhodococcus equi pneumonia",type:"bacteria",lane:"nose"},\n{dz:"Corynebacterium jeikeium line infection",type:"bacteria",lane:"blood"},\n{dz:"Scedosporiosis",type:"fungus",lane:"wound"},\n{dz:"Trichosporonosis",type:"fungus",lane:"blood"},\n{dz:"Emergomycosis",type:"fungus",lane:"nose"},\n{dz:"Mycobacterium kansasii lung disease",type:"bacteria",lane:"nose"},\n];\n',
  },
  {
    queue: 'Q41',
    name: 'where the opportunists pack cards head for',
    find: '"Opisthorchiasis":["liver"],\n};',
    replace:
      '"Opisthorchiasis":["liver"],\n"Stenotrophomonas infection":["lungs"],"Serratia infection":["lungs","tract"],"Enterobacter infection":["lungs","tract"],"Burkholderia cepacia infection":["lungs"],"Rhodococcus equi pneumonia":["lungs"],"Corynebacterium jeikeium line infection":["heart"],"Scedosporiosis":["lungs","brain","skin"],"Trichosporonosis":["skin","kidneys"],"Emergomycosis":["lungs","skin"],"Mycobacterium kansasii lung disease":["lungs"],\n};',
  },
  {
    queue: 'Q41',
    name: "the opportunists pack cards' antigen classes",
    find: '"Opisthorchiasis":"EUK",\n};',
    replace:
      '"Opisthorchiasis":"EUK",\n"Stenotrophomonas infection":"EXB","Serratia infection":"EXB","Enterobacter infection":"EXB","Burkholderia cepacia infection":"EXB","Rhodococcus equi pneumonia":"ICB","Corynebacterium jeikeium line infection":"EXB","Scedosporiosis":"EUK","Trichosporonosis":"EUK","Emergomycosis":"EUK","Mycobacterium kansasii lung disease":"ICB",\n};',
  },
  // Q42, THE MOUTH AND TEETH; Q43, THE EARS; Q44, LICE AND FLEAS (Shantanu, 19 December 2026;
  // docs/LOOK_PLAN.md sections 77 to 79; docs/DEVIATIONS.md #42 to #44). Each changes nothing in a
  // game whose pool does not bring its pack.
  {
    queue: 'Q42',
    name: 'the mouth and teeth, an organ fed from the Gut and home to its own flora',
    find: 'fedBy:["wound"], healAfter:4 },\n',
    replace:
      'fedBy:["wound"], healAfter:4 },\n  mouth:   { name:"Mouth and teeth", kind:"defence", integrity:3, branch:2, effect:"Germs that enter by the Gut start one step further in, and its own bacteria may get into the blood. On Hard, one more infection may arrive", bio:"The mouth is the way in for everything swallowed, and home to hundreds of kinds of bacteria. When the gums are sore and bleeding, those bacteria can get into the blood, which is one way the valves of the heart become infected.", fedBy:["gut"] },\n',
  },
  {
    queue: 'Q43',
    name: 'the Ears, a sense fed from the Nose and Contact, never fatal, that spreads to the brain',
    find: '  mouth:   { name:"Mouth and teeth", kind:"defence", integrity:3, branch:2, effect:"Germs that enter by the Gut start one step further in, and its own bacteria may get into the blood. On Hard, one more infection may arrive", bio:"The mouth is the way in for everything swallowed, and home to hundreds of kinds of bacteria. When the gums are sore and bleeding, those bacteria can get into the blood, which is one way the valves of the heart become infected.", fedBy:["gut"] },\n',
    replace:
      '  mouth:   { name:"Mouth and teeth", kind:"defence", integrity:3, branch:2, effect:"Germs that enter by the Gut start one step further in, and its own bacteria may get into the blood. On Hard, one more infection may arrive", bio:"The mouth is the way in for everything swallowed, and home to hundreds of kinds of bacteria. When the gums are sore and bleeding, those bacteria can get into the blood, which is one way the valves of the heart become infected.", fedBy:["gut"] },\n  ears:    { name:"Ears", kind:"sense", integrity:2, branch:2, effect:"Losing the ears never ends the game. A bacterium left uncoated in them for 3 turns spreads to the brain", bio:"The middle ear is joined to the back of the nose by the Eustachian tube, so germs from a cold can climb into it. Behind the ear is the mastoid bone, and beyond it the brain, which is why an ear infection left alone can become meningitis. Losing your hearing is a real harm, but not one the body dies of.", fedBy:["nose","contact"], nonFatal:true, spreadsTo:{organ:"brain",after:3} },\n',
  },
  {
    queue: 'Q42',
    name: 'the residents of the mouth and the ears',
    find: 'bones:"Osteal macrophage"};',
    replace: 'bones:"Osteal macrophage",mouth:"Oral macrophage",ears:"Ear macrophage"};',
  },
  {
    queue: 'Q42',
    name: 'the cards the mouth pack brings',
    find: '{dz:"Mycobacterium kansasii lung disease",type:"bacteria",lane:"nose"},\n];\n',
    replace:
      '{dz:"Mycobacterium kansasii lung disease",type:"bacteria",lane:"nose"},\n{dz:"Tooth decay",type:"bacteria",lane:"gut"},\n{dz:"Gum disease",type:"bacteria",lane:"gut"},\n{dz:"Trench mouth",type:"bacteria",lane:"gut"},\n{dz:"Oral thrush",type:"fungus",lane:"gut"},\n{dz:"Actinomycosis",type:"bacteria",lane:"gut"},\n{dz:"Noma",type:"bacteria",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q42',
    name: 'where those cards head for',
    find: '"Mycobacterium kansasii lung disease":["lungs"],\n};',
    replace:
      '"Mycobacterium kansasii lung disease":["lungs"],\n"Tooth decay":["mouth"],"Gum disease":["mouth"],"Trench mouth":["mouth"],"Oral thrush":["mouth"],"Actinomycosis":["mouth","lungs"],"Noma":["mouth"],\n};',
  },
  {
    queue: 'Q42',
    name: "those cards' antigen classes",
    find: '"Mycobacterium kansasii lung disease":"ICB",\n};',
    replace:
      '"Mycobacterium kansasii lung disease":"ICB",\n"Tooth decay":"EXB","Gum disease":"EXB","Trench mouth":"EXB","Oral thrush":"EUK","Actinomycosis":"EXB","Noma":"EXB",\n};',
  },
  {
    queue: 'Q43',
    name: 'the cards the ears pack brings',
    find: '{dz:"Noma",type:"bacteria",lane:"gut"},\n];\n',
    replace:
      '{dz:"Noma",type:"bacteria",lane:"gut"},\n{dz:"Middle ear infection",type:"bacteria",lane:"nose"},\n{dz:"Outer ear infection",type:"bacteria",lane:"contact"},\n{dz:"Mastoiditis",type:"bacteria",lane:"nose"},\n{dz:"Otomycosis",type:"fungus",lane:"contact"},\n];\n',
  },
  {
    queue: 'Q43',
    name: 'where those cards head for',
    find: '"Tooth decay":["mouth"],"Gum disease":["mouth"],"Trench mouth":["mouth"],"Oral thrush":["mouth"],"Actinomycosis":["mouth","lungs"],"Noma":["mouth"],\n};',
    replace:
      '"Tooth decay":["mouth"],"Gum disease":["mouth"],"Trench mouth":["mouth"],"Oral thrush":["mouth"],"Actinomycosis":["mouth","lungs"],"Noma":["mouth"],\n"Middle ear infection":["ears"],"Outer ear infection":["ears"],"Mastoiditis":["ears"],"Otomycosis":["ears"],\n};',
  },
  {
    queue: 'Q43',
    name: "those cards' antigen classes",
    find: '"Tooth decay":"EXB","Gum disease":"EXB","Trench mouth":"EXB","Oral thrush":"EUK","Actinomycosis":"EXB","Noma":"EXB",\n};',
    replace:
      '"Tooth decay":"EXB","Gum disease":"EXB","Trench mouth":"EXB","Oral thrush":"EUK","Actinomycosis":"EXB","Noma":"EXB",\n"Middle ear infection":"EXB","Outer ear infection":"EXB","Mastoiditis":"EXB","Otomycosis":"EUK",\n};',
  },
  {
    queue: 'Q44',
    name: 'the cards the lice pack brings',
    find: '{dz:"Otomycosis",type:"fungus",lane:"contact"},\n];\n',
    replace:
      '{dz:"Otomycosis",type:"fungus",lane:"contact"},\n{dz:"Head lice",type:"parasite",lane:"contact"},\n{dz:"Body lice",type:"parasite",lane:"contact"},\n{dz:"Rat fleas",type:"parasite",lane:"contact"},\n{dz:"Tungiasis",type:"parasite",lane:"contact"},\n];\n',
  },
  {
    queue: 'Q44',
    name: 'where those cards head for',
    find: '"Middle ear infection":["ears"],"Outer ear infection":["ears"],"Mastoiditis":["ears"],"Otomycosis":["ears"],\n};',
    replace:
      '"Middle ear infection":["ears"],"Outer ear infection":["ears"],"Mastoiditis":["ears"],"Otomycosis":["ears"],\n"Head lice":["skin"],"Body lice":["skin"],"Rat fleas":["skin"],"Tungiasis":["skin"],\n};',
  },
  {
    queue: 'Q44',
    name: "those cards' antigen classes",
    find: '"Middle ear infection":"EXB","Outer ear infection":"EXB","Mastoiditis":"EXB","Otomycosis":"EUK",\n};',
    replace:
      '"Middle ear infection":"EXB","Outer ear infection":"EXB","Mastoiditis":"EXB","Otomycosis":"EUK",\n"Head lice":"EUK","Body lice":"EUK","Rat fleas":"EUK","Tungiasis":"EUK",\n};',
  },
  {
    queue: 'Q42',
    name: 'where the mumps, cold sores and hand, foot and mouth really go, with the mouth in play',
    find: '"Brucellosis":["bones","spleen","liver"]};',
    replace:
      '"Brucellosis":["bones","spleen","liver"],"Mumps":["mouth","brain","tract"],"Cold sore":["mouth","brain"],"Hand-foot-and-mouth":["mouth","skin"]};',
  },
  {
    queue: 'Q44',
    name: 'the carriers and the germs each passes on',
    find: '\nconst ACQUIRED=',
    replace:
      '\nconst VECTORS={"every":3,"carries":{"Head lice":[],"Body lice":["Epidemic typhus","Trench fever","Louse-borne relapsing fever"],"Pubic lice":[],"Rat fleas":["Plague","Murine typhus"],"Tungiasis":[]}};\nconst ACQUIRED=',
  },
  {
    queue: 'Q43',
    name: 'an organ that is never fatal does not end the game',
    find: 'function organFallen(g,o){ if(!g.organs[o] || g.organs[o].hp>0) return false; ',
    replace:
      'function organFallen(g,o){ if(!g.organs[o] || g.organs[o].hp>0) return false; if(ORGANS[o].nonFatal) return false; ',
  },
  {
    queue: 'Q43',
    name: 'a germ settled in an organ it will spread from does not march',
    find: '    if(iv.inNode) return;\n    const enteredHubLastTurn',
    replace: '    if(iv.inNode) return;\n    if(iv.settled) return;\n    const enteredHubLastTurn',
  },
  {
    queue: 'Q43',
    name: 'an uncoated bacterium that reaches the Ears settles there',
    find: '    if(!climbs) g.invaders=g.invaders.filter(x=>x.id!==iv.id);\n',
    replace:
      '    const spreadsTo=ORGANS[iv.organ].spreadsTo;\n    const settles=!climbs && !!spreadsTo && iv.type==="bacteria" && !iv.tagged && g.organList.includes(spreadsTo.organ);\n    if(!climbs && !settles) g.invaders=g.invaders.filter(x=>x.id!==iv.id);\n',
  },
  {
    queue: 'Q43',
    name: 'and is said to have settled',
    find: '    if(climbs){ iv.organ="kidneys";',
    replace:
      '    if(settles && spreadsTo){ iv.step=0; iv.settled=spreadsTo.after;\n      pushLog(g,`<b>${iv.disease}</b> settled in the ${ORGANS[iv.organ].name}. Left uncoated, it will spread to the ${ORGANS[spreadsTo.organ].name}.`,"bad"); }\n    if(climbs){ iv.organ="kidneys";',
  },
  {
    queue: 'Q43',
    name: 'a settled germ left uncoated moves on; and (Q44) a carrier passes on its germs',
    find: '    if(bites.length) snap("Worms feed");\n  }\n',
    replace:
      '    if(bites.length) snap("Worms feed");\n  }\n  { const moved=[];\n    g.invaders.forEach(iv=>{ if(!iv.settled || iv.tagged) return; iv.settled-=1; if(iv.settled>0) return;\n      const from=iv.organ; const to=ORGANS[from].spreadsTo?ORGANS[from].spreadsTo.organ:undefined; delete iv.settled;\n      if(!to || !g.organList.includes(to)) return;\n      iv.organ=to; iv.zone="branch"; iv.step=branchLen(to); moved.push(iv);\n      pushLog(g,`<b>${iv.disease}</b> spread from the ${ORGANS[from].name} to the <b>${ORGANS[to].name}</b>.`,"bad"); });\n    if(moved.length) snap("Germs spread from an organ");\n  }\n  if(g.vectors && g.turn<=g.maxTurn){ const passed=[];\n    g.invaders.forEach(iv=>{ if(!iv.lodged || iv.type!=="parasite" || iv.tagged) return;\n      const carries=VECTORS.carries[iv.disease]; if(!carries || !carries.length) return;\n      iv.vectorClock=(iv.vectorClock||VECTORS.every)-1; if(iv.vectorClock>0) return; iv.vectorClock=VECTORS.every;\n      const fromDeck=g.deck.filter(c=>carries.includes(c.dz)); const fromDiscard=g.discard.filter(c=>carries.includes(c.dz));\n      const pool=fromDeck.length?fromDeck:fromDiscard; if(!pool.length) return;\n      const c=pool[Math.floor(Math.random()*pool.length)];\n      if(fromDeck.length){ g.deck.splice(g.deck.indexOf(c),1); g.discard.push(c); }\n      const germ=makeInvader(g,c); germ.carrier=iv.disease; if(memoryHit(g,c.dz) && c.type!=="venom") germ.remembered=true;\n      g.invaders.push(germ); g.everInfected=true; g.seen[c.dz]=true; passed.push(c.dz);\n      pushLog(g,`<b>${iv.disease}</b> passed on <b>${c.dz}</b> with a bite.`,"bad"); });\n    if(passed.length) snap("Carriers pass on germs");\n  }\n',
  },
  {
    queue: 'Q44',
    name: 'a louse or flea that reaches the Skin settles there',
    find: '  if(wormLodge.length) snap("Worms lodge in the tissue");\n',
    replace:
      '  if(wormLodge.length) snap("Worms lodge in the tissue");\n  if(g.vectors){ const settle=arrivals.filter(iv=>iv.organ==="skin" && VECTORS.carries[iv.disease]!==undefined);\n    settle.forEach(iv=>{ iv.lodged=true; iv.step=0; iv.vectorClock=VECTORS.every;\n      const i=arrivals.indexOf(iv); if(i>=0) arrivals.splice(i,1);\n      if(g.organs.skin) g.organs.skin.clear=0;\n      pushLog(g,`<b>${iv.disease}</b> settled on the ${ORGANS.skin.name}.`,"bad"); });\n    if(settle.length) snap("Carriers settle on the skin");\n  }\n',
  },
  {
    queue: 'Q44',
    name: 'carriers only in a game whose pool brings them',
    find: '  if(pool && pool.mechanics && pool.mechanics.includes("ownFlora")) g.flora=true;\n',
    replace:
      '  if(pool && pool.mechanics && pool.mechanics.includes("ownFlora")) g.flora=true;\n  if(pool && pool.mechanics && pool.mechanics.includes("vectors")) g.vectors=true;\n',
  },
  {
    queue: 'Q45',
    name: 'the cards the parts already built can hold',
    find: '{dz:"Tungiasis",type:"parasite",lane:"contact"},\n];\n',
    replace:
      '{dz:"Tungiasis",type:"parasite",lane:"contact"},\n{dz:"Vesicular stomatitis",type:"virus",lane:"contact"},\n{dz:"Gongylonemiasis",type:"worm",lane:"gut"},\n{dz:"Lemierre syndrome",type:"bacteria",lane:"gut"},\n{dz:"Strep anginosus abscess",type:"bacteria",lane:"gut"},\n{dz:"Brazilian purpuric fever",type:"bacteria",lane:"contact"},\n{dz:"Microsporidial keratitis",type:"hidden",lane:"contact"},\n{dz:"Thelaziasis",type:"worm",lane:"bite"},\n{dz:"Toxocariasis",type:"worm",lane:"gut"},\n{dz:"Newcastle disease conjunctivitis",type:"virus",lane:"contact"},\n{dz:"Dermatophilosis",type:"bacteria",lane:"contact"},\n{dz:"Erythrasma",type:"bacteria",lane:"contact"},\n{dz:"Pinta",type:"bacteria",lane:"contact"},\n{dz:"Rickettsialpox",type:"bacteria",lane:"bite"},\n{dz:"Black piedra",type:"fungus",lane:"contact"},\n{dz:"Tinea nigra",type:"fungus",lane:"contact"},\n{dz:"Entomophthoromycosis",type:"fungus",lane:"wound"},\n{dz:"Lobomycosis",type:"fungus",lane:"wound"},\n{dz:"Pityriasis versicolor",type:"fungus",lane:"contact"},\n{dz:"Mucocutaneous leishmaniasis",type:"parasite",lane:"bite"},\n{dz:"Cowpox",type:"virus",lane:"contact"},\n{dz:"Pseudocowpox",type:"virus",lane:"contact"},\n{dz:"Tanapox",type:"virus",lane:"bite"},\n{dz:"Vaccinia infection",type:"virus",lane:"contact"},\n{dz:"Gnathostomiasis",type:"worm",lane:"gut"},\n{dz:"Mansonellosis",type:"worm",lane:"bite"},\n{dz:"Sparganosis",type:"worm",lane:"gut"},\n{dz:"Cercarial dermatitis",type:"worm",lane:"contact"},\n{dz:"B. cereus food poisoning",type:"bacteria",lane:"gut"},\n{dz:"Whipple disease",type:"bacteria",lane:"gut"},\n{dz:"Dientamoebiasis",type:"parasite",lane:"gut"},\n{dz:"Sarcocystosis",type:"hidden",lane:"gut"},\n{dz:"Intestinal capillariasis",type:"worm",lane:"gut"},\n{dz:"Oesophagostomiasis",type:"worm",lane:"gut"},\n{dz:"Thorny-headed worm infection",type:"worm",lane:"gut"},\n{dz:"Trichostrongyliasis",type:"worm",lane:"gut"},\n{dz:"Mycoplasma hominis infection",type:"bacteria",lane:"contact"},\n{dz:"Ureaplasma infection",type:"bacteria",lane:"contact"},\n{dz:"Barmah Forest fever",type:"virus",lane:"bite"},\n{dz:"Sindbis fever",type:"virus",lane:"bite"},\n{dz:"Onyong-nyong fever",type:"virus",lane:"bite"},\n{dz:"Kingella kingae infection",type:"bacteria",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q45',
    name: 'where those cards head for',
    find: '"Head lice":["skin"],"Body lice":["skin"],"Rat fleas":["skin"],"Tungiasis":["skin"],\n};',
    replace:
      '"Head lice":["skin"],"Body lice":["skin"],"Rat fleas":["skin"],"Tungiasis":["skin"],\n"Vesicular stomatitis":["mouth","skin"],"Gongylonemiasis":["mouth"],"Lemierre syndrome":["lungs"],"Strep anginosus abscess":["brain","liver","lungs"],"Brazilian purpuric fever":["eyes","skin","kidneys"],"Microsporidial keratitis":["eyes"],"Thelaziasis":["eyes"],"Toxocariasis":["eyes","liver","brain"],"Newcastle disease conjunctivitis":["eyes"],"Dermatophilosis":["skin"],"Erythrasma":["skin"],"Pinta":["skin"],"Rickettsialpox":["skin"],"Black piedra":["skin"],"Tinea nigra":["skin"],"Entomophthoromycosis":["skin"],"Lobomycosis":["skin"],"Pityriasis versicolor":["skin"],"Mucocutaneous leishmaniasis":["skin","mouth"],"Cowpox":["skin"],"Pseudocowpox":["skin"],"Tanapox":["skin"],"Vaccinia infection":["skin"],"Gnathostomiasis":["skin","brain","eyes"],"Mansonellosis":["skin"],"Sparganosis":["skin","brain","eyes"],"Cercarial dermatitis":["skin"],"B. cereus food poisoning":["gut"],"Whipple disease":["gut","heart","brain"],"Dientamoebiasis":["gut"],"Sarcocystosis":["gut"],"Intestinal capillariasis":["gut"],"Oesophagostomiasis":["gut"],"Thorny-headed worm infection":["gut"],"Trichostrongyliasis":["gut"],"Mycoplasma hominis infection":["tract"],"Ureaplasma infection":["tract","lungs"],"Barmah Forest fever":["bones","skin"],"Sindbis fever":["bones","skin"],"Onyong-nyong fever":["bones","skin"],"Kingella kingae infection":["bones","heart"],\n};',
  },
  {
    queue: 'Q45',
    name: "those cards' antigen classes",
    find: '"Head lice":"EUK","Body lice":"EUK","Rat fleas":"EUK","Tungiasis":"EUK",\n};',
    replace:
      '"Head lice":"EUK","Body lice":"EUK","Rat fleas":"EUK","Tungiasis":"EUK",\n"Vesicular stomatitis":"ENV","Gongylonemiasis":"EUK","Lemierre syndrome":"EXB","Strep anginosus abscess":"EXB","Brazilian purpuric fever":"EXB","Microsporidial keratitis":"EUK","Thelaziasis":"EUK","Toxocariasis":"EUK","Newcastle disease conjunctivitis":"ENV","Dermatophilosis":"EXB","Erythrasma":"EXB","Pinta":"EXB","Rickettsialpox":"ICB","Black piedra":"EUK","Tinea nigra":"EUK","Entomophthoromycosis":"EUK","Lobomycosis":"EUK","Pityriasis versicolor":"EUK","Mucocutaneous leishmaniasis":"EUK","Cowpox":"ENV","Pseudocowpox":"ENV","Tanapox":"ENV","Vaccinia infection":"ENV","Gnathostomiasis":"EUK","Mansonellosis":"EUK","Sparganosis":"EUK","Cercarial dermatitis":"EUK","B. cereus food poisoning":"EXB","Whipple disease":"ICB","Dientamoebiasis":"EUK","Sarcocystosis":"EUK","Intestinal capillariasis":"EUK","Oesophagostomiasis":"EUK","Thorny-headed worm infection":"EUK","Trichostrongyliasis":"EUK","Mycoplasma hominis infection":"EXB","Ureaplasma infection":"EXB","Barmah Forest fever":"ENV","Sindbis fever":"ENV","Onyong-nyong fever":"ENV","Kingella kingae infection":"EXB",\n};',
  },
  {
    queue: 'Q45',
    name: 'the germs among them that live on the body',
    find: '"Endocarditis":"skin","Candida":"gut"};',
    replace:
      '"Endocarditis":"skin","Candida":"gut","Lemierre syndrome":"mouth","Strep anginosus abscess":"mouth","Kingella kingae infection":"mouth","Pityriasis versicolor":"skin"};',
  },
  // Q46, THE MUSCLES (Shantanu, 22 December 2026; docs/LOOK_PLAN.md section 81; docs/DEVIATIONS.md
  // #46). Changes nothing in a game whose pool does not bring the muscles pack.
  {
    queue: 'Q46',
    name: 'the Muscles, a structure fed from a Wound, never fatal, whose damage may hurt the kidneys',
    find: 'fedBy:["nose","contact"], nonFatal:true, spreadsTo:{organ:"brain",after:3} },\n',
    replace:
      'fedBy:["nose","contact"], nonFatal:true, spreadsTo:{organ:"brain",after:3} },\n  muscles: { name:"Muscles", kind:"structure", integrity:3, branch:3, effect:"Losing the muscles never ends the game. Each time they are damaged, the kidneys may be hurt too", bio:"Muscle that is badly damaged breaks down and spills a protein called myoglobin into the blood. The kidneys filter it out, and too much of it clogs and harms them, which is why a crushed or infected muscle can lead to kidney failure. A body can live with badly damaged muscles: the danger is to the kidneys.", fedBy:["wound"], nonFatal:true, alsoHurts:{organ:"kidneys",on:2} },\n',
  },
  {
    queue: 'Q46',
    name: 'the resident of the muscles',
    find: 'ears:"Ear macrophage"};',
    replace: 'ears:"Ear macrophage",muscles:"Muscle macrophage"};',
  },
  {
    queue: 'Q46',
    name: 'the cards of the muscles pack, and two more opportunists',
    find: '{dz:"Kingella kingae infection",type:"bacteria",lane:"gut"},\n];\n',
    replace:
      '{dz:"Kingella kingae infection",type:"bacteria",lane:"gut"},\n{dz:"Trichinosis",type:"worm",lane:"gut"},\n{dz:"Tropical pyomyositis",type:"bacteria",lane:"wound"},\n{dz:"Clostridium sordellii infection",type:"bacteria",lane:"wound"},\n{dz:"Muscle microsporidiosis",type:"hidden",lane:"gut"},\n{dz:"Taenia crassiceps infection",type:"worm",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q46',
    name: 'where those cards head for',
    find: '"Kingella kingae infection":["bones","heart"],\n};',
    replace:
      '"Kingella kingae infection":["bones","heart"],\n"Trichinosis":["muscles"],"Tropical pyomyositis":["muscles"],"Clostridium sordellii infection":["muscles"],"Muscle microsporidiosis":["muscles"],"Taenia crassiceps infection":["muscles","skin"],\n};',
  },
  {
    queue: 'Q46',
    name: "those cards' antigen classes",
    find: '"Kingella kingae infection":"EXB",\n};',
    replace:
      '"Kingella kingae infection":"EXB",\n"Trichinosis":"EUK","Tropical pyomyositis":"EXB","Clostridium sordellii infection":"EXB","Muscle microsporidiosis":"EUK","Taenia crassiceps infection":"EUK",\n};',
  },
  {
    queue: 'Q46',
    name: 'where gas gangrene, necrotising fasciitis, sarcocystosis and Coxsackie B really go, with the muscles in play',
    find: '"Hand-foot-and-mouth":["mouth","skin"]};',
    replace:
      '"Hand-foot-and-mouth":["mouth","skin"],"Gas gangrene":["muscles","kidneys"],"Necrotising fasciitis":["skin","muscles"],"Sarcocystosis":["gut","muscles"],"Coxsackie B virus infection":["heart","muscles","brain"]};',
  },
  {
    queue: 'Q46',
    name: 'an organ whose damage may hurt another',
    find: 'function organFallen(g,o){',
    replace:
      'function alsoHurts(g,o){ const a=ORGANS[o].alsoHurts; if(!a || !g.organList.includes(a.organ)) return; if(d6()>a.on) return;\n  const org=g.organs[a.organ]; if(!org) return; org.hp=Math.max(0,org.hp-1); org.clear=0; g.stats.organHits++;\n  pushLog(g,`The damaged ${ORGANS[o].name} also hurt the <b>${ORGANS[a.organ].name}</b>: integrity ${org.hp}/${org.max}.`,"bad");\n  if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(a.organ); } }\nfunction organFallen(g,o){',
  },
  {
    queue: 'Q46',
    name: 'an organ reached by an invader may hurt another',
    find: '    if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n    if(settles && spreadsTo){',
    replace:
      '    if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n    alsoHurts(g,iv.organ);\n    if(settles && spreadsTo){',
  },
  {
    queue: 'Q46',
    name: 'so may an organ a lodged worm chews',
    find: 'bites.push(iv);\n          if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n',
    replace:
      'bites.push(iv);\n          if(org.hp===0 && !org.failed){ org.failed=true; g.stats.failures.push(iv.organ); }\n          alsoHurts(g,iv.organ);\n',
  },
  {
    queue: 'Q46',
    name: 'so may an organ a granule blast burns',
    find: '— integrity ${org.hp}/${org.max}.`,"bad");\n      }\n      else if(iv.zone==="branch" && iv.organ==="eyes"',
    replace:
      '— integrity ${org.hp}/${org.max}.`,"bad");\n        alsoHurts(g,iv.organ);\n      }\n      else if(iv.zone==="branch" && iv.organ==="eyes"',
  },
  {
    queue: 'Q46',
    name: 'and so may an organ a cytokine storm burns',
    find: 'took the damage.`; }',
    replace: 'took the damage.`; alsoHurts(g,o); }',
  },
  // Q47, THE THROAT AND SINUSES (Shantanu, 22 December 2026; docs/LOOK_PLAN.md section 82;
  // docs/DEVIATIONS.md #47): one organ of the kind defence, fed straight from the Nose, a barrier
  // as the Gut is; four cards in a locked pack, and seven cards sent to it where it is in play.
  {
    queue: 'Q47',
    name: 'the Throat and sinuses, a barrier fed from the Nose',
    find: 'fedBy:["wound"], nonFatal:true, alsoHurts:{organ:"kidneys",on:2} },\n',
    replace:
      'fedBy:["wound"], nonFatal:true, alsoHurts:{organ:"kidneys",on:2} },\n  throat: { name:"Throat and sinuses", kind:"defence", integrity:3, branch:2, effect:"Germs that enter by the Nose start one step further in. On Hard, one more infection may arrive", bio:"The nose, the sinuses and the throat are lined with sticky mucus that traps germs, and the tonsils at the back of the throat are full of immune cells. When the lining is sore and swollen, germs get through it more easily. A throat that swells shut can stop a person breathing, which is why some throat infections are emergencies.", fedBy:["nose"] },\n',
  },
  {
    queue: 'Q47',
    name: 'the resident of the throat',
    find: 'muscles:"Muscle macrophage"};',
    replace: 'muscles:"Muscle macrophage",throat:"Tonsil macrophage"};',
  },
  {
    queue: 'Q47',
    name: 'the cards of the throat pack',
    find: '{dz:"Taenia crassiceps infection",type:"worm",lane:"gut"},\n];\n',
    replace:
      '{dz:"Taenia crassiceps infection",type:"worm",lane:"gut"},\n{dz:"Halzoun",type:"parasite",lane:"gut"},\n{dz:"Arcanobacterium sore throat",type:"bacteria",lane:"nose"},\n{dz:"Lagochilascariasis",type:"worm",lane:"gut"},\n{dz:"Throat fluke infection",type:"worm",lane:"gut"},\n];\n',
  },
  {
    queue: 'Q47',
    name: 'where those cards head for',
    find: '"Taenia crassiceps infection":["muscles","skin"],\n};',
    replace:
      '"Taenia crassiceps infection":["muscles","skin"],\n"Halzoun":["throat"],"Arcanobacterium sore throat":["throat"],"Lagochilascariasis":["throat"],"Throat fluke infection":["throat"],\n};',
  },
  {
    queue: 'Q47',
    name: "those cards' antigen classes",
    find: '"Taenia crassiceps infection":"EUK",\n};',
    replace:
      '"Taenia crassiceps infection":"EUK",\n"Halzoun":"EUK","Arcanobacterium sore throat":"EXB","Lagochilascariasis":"EUK","Throat fluke infection":"EUK",\n};',
  },
  {
    queue: 'Q47',
    name: 'where strep throat, scarlet fever, diphtheria, croup, the common cold, mucormycosis and glandular fever really go, with the throat in play',
    find: '"Coxsackie B virus infection":["heart","muscles","brain"]};',
    replace:
      '"Coxsackie B virus infection":["heart","muscles","brain"],"Strep throat":["throat","heart","kidneys"],"Scarlet fever":["throat","skin","heart"],"Diphtheria":["throat"],"Croup":["throat"],"Common cold":["throat"],"Mucormycosis":["throat","brain"],"Glandular fever":["throat","spleen","liver"]};',
  },
  {
    queue: 'Q47',
    name: 'the extra infection on Hard names the mouth and the throat, where the mouth was said to be the tract',
    find: 'else pushLog(g,`The inflamed tract lets one more infection in.`,"bad");',
    replace:
      'else if(damaged(g,"tract")) pushLog(g,`The inflamed tract lets one more infection in.`,"bad"); else if(damaged(g,"mouth")) pushLog(g,`The sore mouth lets one more infection in.`,"bad"); else pushLog(g,`The sore throat lets one more infection in.`,"bad");',
  },
  // Q48, AN OUTBREAK (for scenarios; docs/LOOK_PLAN.md §86; docs/DEVIATIONS.md #48): a game may be
  // handed an outbreak: its diseases' chances turn by turn, the chance of an ordinary draw, the
  // turns its disease is named or stops arriving, and its last turn. Every other game is untouched.
  {
    queue: 'Q48',
    name: 'a game may be handed an outbreak, which has no crises and no Pathogen X',
    find: '  if(g.flags.crisisEvents){ scheduleEvents(g); fireTurnStart(g); }\n',
    replace:
      '  if(cfg.outbreak){ const o=cfg.outbreak, dzs=o.arrivals.map(a=>a.dz), ok=n=>Number.isFinite(n)&&n>=0&&n<=1;\n    for(const a of o.arrivals){ const c=cardNamed(a.dz); if(!c||c.novel) throw new Error(\'newGame: no card can break out as "\'+a.dz+\'"\'); if(!a.chance.every(ok)) throw new Error(\'newGame: "\'+a.dz+\'" has a chance that is none\'); }\n    if(new Set(dzs).size!==dzs.length) throw new Error("newGame: an outbreak names a disease twice");\n    if(!ok(o.background)) throw new Error("newGame: the background chance is none");\n    const T=Math.max(0,...o.arrivals.map(a=>a.chance.length)); for(let t=0;t<T;t++){ let sum=0; for(const a of o.arrivals) sum+=(a.chance[t]||0); if(sum>1+1e-9) throw new Error("newGame: the chances on turn "+(t+1)+" add up past 1"); }\n    for(const e of o.events){ if(!dzs.includes(e.dz)) throw new Error(\'newGame: no outbreak disease is named "\'+e.dz+\'"\'); if(!Number.isInteger(e.turn)||e.turn<1) throw new Error("newGame: an outbreak event falls on no turn"); }\n    if(o.lastTurn!==undefined){ if(!Number.isInteger(o.lastTurn)||o.lastTurn<1) throw new Error("newGame: an outbreak ends on no turn"); g.maxTurn=o.lastTurn; }\n    g.deck=g.deck.filter(c=>!dzs.includes(c.dz));\n    g.outbreak={arrivals:o.arrivals.map(a=>({dz:a.dz,chance:a.chance.slice()})),background:o.background,events:o.events.map(e=>({turn:e.turn,kind:e.kind,dz:e.dz}))}; }\n  if(g.flags.crisisEvents && !g.outbreak){ scheduleEvents(g); fireTurnStart(g); }\n',
  },
  {
    queue: 'Q48',
    name: 'no Pathogen X in an outbreak',
    find: '  if(g.flags.tierB){\n    const chance = diff==="hard"',
    replace: '  if(g.flags.tierB && !g.outbreak){\n    const chance = diff==="hard"',
  },
  {
    queue: 'Q48',
    name: 'a cell that stands with an unknown infection names it, in an outbreak as with damaged eyes',
    find: 'if(g.organs.eyes) revealBySight(g); return result; }',
    replace: 'if(g.organs.eyes || g.outbreak) revealBySight(g); return result; }',
  },
  {
    queue: 'Q48',
    name: 'an infection a cell names is no longer unknown either',
    find: 'if(!near) return; delete iv.unseen; g.seen[iv.disease]=true;',
    replace: 'if(!near) return; delete iv.unseen; delete iv.unknown; g.seen[iv.disease]=true;',
  },
  {
    queue: 'Q48',
    name: "an outbreak's events fall as the turn's draw begins",
    find: '      g.drawnList=[];\n      // the novel pathogen',
    replace:
      '      g.drawnList=[];\n      if(g.outbreak) for(const e of g.outbreak.events){ if(e.turn!==g.turn) continue;\n        if(e.kind==="reveal"){ for(const iv of g.invaders) if(iv.unseen && iv.disease===e.dz){ delete iv.unseen; delete iv.unknown; } g.seen[e.dz]=true; pushLog(g,`The infection has been identified: <b>${e.dz}</b>.`,"good"); }\n        else pushLog(g,`<b>${e.dz}</b> no longer arrives: the chain of infection has been cut.`,"good"); }\n      // the novel pathogen',
  },
  {
    queue: 'Q48',
    name: "a slot of an outbreak's turn: one of its diseases, an ordinary draw, or quiet",
    find: '        let c;\n        const known=written?[]:Object.keys(g.seen);\n        if(g.turn<=g.maxTurn && known.length && Math.random()<REINFECT_PC){\n          const pool=known.filter(dz=>dz!=="Pathogen X"&&!(MOTHER.cards[dz]&&MOTHER.cards[dz].only));',
    replace:
      '        let c;\n        let pick="ordinary";\n        if(g.outbreak && !written){ const r=Math.random(); let at=0; pick=undefined;\n          for(const a of g.outbreak.arrivals){ if(g.outbreak.events.some(e=>e.kind==="stop"&&e.dz===a.dz&&e.turn<=g.turn)) continue; at+=(a.chance[g.turn-1]||0); if(r<at){ pick=cardNamed(a.dz)||null; break; } }\n          if(pick===undefined) pick = r<at+(1-at)*g.outbreak.background ? "ordinary" : null; }\n        if(pick===null) continue;\n        if(pick!=="ordinary") c=pick;\n        const known=(written||pick!=="ordinary")?[]:Object.keys(g.seen);\n        if(g.turn<=g.maxTurn && known.length && Math.random()<REINFECT_PC){\n          const pool=known.filter(dz=>dz!=="Pathogen X"&&!(MOTHER.cards[dz]&&MOTHER.cards[dz].only)&&!(g.outbreak&&g.outbreak.arrivals.some(a=>a.dz===dz)));',
  },
  {
    queue: 'Q48',
    name: "an outbreak's disease is dealt exactly, with no worm cap",
    find: '        if(!written) c=respectWormCap(g, c);',
    replace: '        if(!written && pick==="ordinary") c=respectWormCap(g, c);',
  },
  {
    queue: 'Q48',
    name: 'an outbreak nobody has named yet arrives as an unknown infection',
    find: '        if(eyesDamaged(g) && !(memoryHit(g,c.dz) && c.type!=="venom")) iv.unseen=true;\n        const entryMsg = iv.unseen\n',
    replace:
      '        if(eyesDamaged(g) && !(memoryHit(g,c.dz) && c.type!=="venom")) iv.unseen=true;\n        const unknown = !!g.outbreak && g.seen[c.dz]!==true && g.outbreak.events.some(e=>e.kind==="reveal"&&e.dz===c.dz&&e.turn>g.turn) && !(memoryHit(g,c.dz) && c.type!=="venom");\n        if(unknown){ iv.unseen=true; iv.unknown=true; }\n        const entryMsg = unknown\n          ? `An unknown infection entered. Nobody yet knows what it is.`\n          : iv.unseen\n',
  },
  {
    queue: 'Q48',
    name: 'the card drawn for an unknown infection says it is unknown',
    find: '        const shown=iv.unseen?{...c,unseen:true}:c;',
    replace:
      '        const shown=iv.unseen?(unknown?{...c,unseen:true,unknown:true}:{...c,unseen:true}):c;',
  },
  // Q49, A DISEASE NEW TO THE BODY, IN AN OUTBREAK (docs/LOOK_PLAN.md §87; docs/DEVIATIONS.md #49):
  // an outbreak's disease may be marked new to the body, so its antibodies need the clone found
  // first, a step a turn, and it still hides as a virus; and marked as having no vaccine.
  {
    queue: 'Q49',
    name: 'an outbreak keeps whether its disease is new to the body and whether a vaccine exists',
    find: 'g.outbreak={arrivals:o.arrivals.map(a=>({dz:a.dz,chance:a.chance.slice()})),',
    replace:
      'g.outbreak={arrivals:o.arrivals.map(a=>Object.assign({dz:a.dz,chance:a.chance.slice()},a.novel?{novel:true}:{},a.noVaccine?{noVaccine:true}:{})),',
  },
  {
    queue: 'Q49',
    name: "an outbreak's disease new to the body arrives needing its clone found",
    find: '        const iv=makeInvader(g, c, fromMother);\n        if(iv.type==="worm") noteWorm(g);\n',
    replace:
      '        const iv=makeInvader(g, c, fromMother);\n        if(iv.type==="worm") noteWorm(g);\n        if(g.outbreak && g.outbreak.arrivals.some(x=>x.dz===c.dz&&x.novel)){ iv.novel=true; g.novelSeen=true; }\n',
  },
  {
    queue: 'Q49',
    name: 'in an outbreak of a disease new to the body the clone search goes one step a turn',
    find: '      if(apNow(g)<1) return err("No Action Points.");\n      spendAP(g,g._actingPid,1); g.clone++;',
    replace:
      '      const slow=!!g.outbreak && g.outbreak.arrivals.some(x=>x.novel);\n      if(slow && g.cloneTurn===g.turn) return err("Your B-Cells have searched this turn. The search goes on next turn.");\n      if(apNow(g)<1) return err("No Action Points.");\n      spendAP(g,g._actingPid,1); if(slow) g.cloneTurn=g.turn; g.clone++;',
  },
  {
    queue: 'Q49',
    name: "an outbreak's disease new to the body still hides as a virus",
    find: '      if(iv.novel) return;\n      const r=d6(),hit=r<=INFECT_ON;',
    replace:
      '      if(iv.novel && !(g.outbreak && g.outbreak.arrivals.some(x=>x.dz===iv.disease&&x.novel))) return;\n      const r=d6(),hit=r<=INFECT_ON;',
  },
  {
    queue: 'Q49',
    name: "no vaccine against an outbreak's disease that has none",
    find: '      if(g.memory[dz]) return err("You are already immune to that.");',
    replace:
      '      if(g.outbreak && g.outbreak.arrivals.some(x=>x.dz===dz&&x.noVaccine)) return err(`There is no vaccine against ${dz} yet.`);\n      if(g.memory[dz]) return err("You are already immune to that.");',
  },
  // Q50, AN OUTBREAK THE PLAYER RESPONDS TO (Shantanu, 23 December 2026; docs/LOOK_PLAN.md §88;
  // docs/DEVIATIONS.md #50): its disease may arrive on top of the turn's other infections, at a set
  // step, already inside cells; the player may name it, send samples to the lab, protect the
  // hospital and trace contacts; and the Killer T-Cell waits for the clone, as the antibodies do.
  {
    queue: 'Q50',
    name: 'an outbreak keeps where and how its disease arrives, and what the player may do about it',
    find: '    g.deck=g.deck.filter(c=>!dzs.includes(c.dz));\n    g.outbreak={arrivals:o.arrivals.map(a=>Object.assign({dz:a.dz,chance:a.chance.slice()},a.novel?{novel:true}:{},a.noVaccine?{noVaccine:true}:{})),background:o.background,events:o.events.map(e=>({turn:e.turn,kind:e.kind,dz:e.dz}))}; }',
    replace:
      '    for(const a of o.arrivals){ if(a.at===undefined) continue; if(!organList.includes(a.at.organ)) throw new Error(\'newGame: "\'+a.dz+\'" arrives at an organ not in play\'); if(!Number.isInteger(a.at.step)||a.at.step<1||a.at.step>branchLen(a.at.organ)) throw new Error(\'newGame: "\'+a.dz+\'" cannot arrive at step \'+String(a.at.step)); }\n    const r=o.response;\n    if(r){ if(!dzs.includes(r.dz)) throw new Error(\'newGame: no outbreak disease is named "\'+r.dz+\'"\'); if(!r.suspects.includes(r.answer)||new Set(r.suspects).size!==r.suspects.length) throw new Error("newGame: the suspects do not hold the answer once"); if(!Number.isInteger(r.nameBy)||r.nameBy<1) throw new Error("newGame: an outbreak is named on no turn");\n      if(![r.cost.guess,r.cost.lab,r.cost.protect,r.cost.trace].every(n=>Number.isInteger(n)&&n>=0)) throw new Error("newGame: a response costs what is not a number of Action Points"); if(!ok(r.protectTimes)) throw new Error("newGame: protecting multiplies by no chance"); if(!Number.isInteger(r.traceAfter)||r.traceAfter<0) throw new Error("newGame: tracing stops it after no number of turns"); }\n    g.deck=g.deck.filter(c=>!dzs.includes(c.dz));\n    g.outbreak={arrivals:o.arrivals.map(a=>Object.assign({dz:a.dz,chance:a.chance.slice()},a.novel?{novel:true}:{},a.noVaccine?{noVaccine:true}:{},a.onTop?{onTop:true}:{},a.at?{at:{organ:a.at.organ,step:a.at.step}}:{},a.insideCells?{insideCells:true}:{})),background:o.background,events:o.events.map(e=>({turn:e.turn,kind:e.kind,dz:e.dz}))};\n    if(r) g.outbreak.response={dz:r.dz,answer:r.answer,suspects:r.suspects.slice(),nameBy:r.nameBy,cost:Object.assign({},r.cost),protectTimes:r.protectTimes,traceAfter:r.traceAfter,ruledOut:[],named:false}; }',
  },
  {
    queue: 'Q50',
    name: 'in an outbreak the player must name, the doctors name the germ and your cells do not',
    find: 'function revealBySight(g){ g.invaders.forEach(iv=>{ if(!iv.unseen) return; const near',
    replace:
      'function revealBySight(g){ const doctorsName=!!(g.outbreak&&g.outbreak.response); g.invaders.forEach(iv=>{ if(!iv.unseen) return; if(iv.unknown && doctorsName) return; const near',
  },
  {
    queue: 'Q50',
    name: "the player's response to an outbreak, and its disease arriving on top of the turn's other infections",
    find: 'function revealBySight(g){',
    replace:
      'function outbreakStopped(g,o,dz){ if(o.events.some(e=>e.kind==="stop"&&e.dz===dz&&e.turn<=g.turn)) return true; const r=o.response; return !!r && r.dz===dz && r.traceStop!==undefined && g.turn>=r.traceStop; }\nfunction arriveOnTop(g,a){ const o=g.outbreak; if(!o) return;\n  const r=o.response&&o.response.dz===a.dz?o.response:undefined, base=a.chance[g.turn-1]||0, times=r&&r.protected?r.protectTimes:1, traced=!!r&&r.traceStop!==undefined&&g.turn>=r.traceStop;\n  if(r && base>0) r.prevented=(r.prevented||0)+(traced?base:base*(1-times));\n  if(outbreakStopped(g,o,a.dz)) return;\n  if(!(Math.random()<base*times)) return;\n  const c=cardNamed(a.dz); if(!c) return;\n  const iv=makeInvader(g,c);\n  if(a.insideCells) iv.type="hidden";\n  if(a.at){ iv.zone="branch"; iv.organ=a.at.organ; iv.step=a.at.step; iv.forced=null; }\n  if(a.novel){ iv.novel=true; g.novelSeen=true; }\n  const unknown=g.seen[c.dz]!==true && (o.response&&o.response.dz===c.dz ? !o.response.named : o.events.some(e=>e.kind==="reveal"&&e.dz===c.dz&&e.turn>g.turn));\n  if(unknown){ iv.unseen=true; iv.unknown=true; }\n  g.invaders.push(iv); g.everInfected=true;\n  const shown=unknown?{...c,unseen:true,unknown:true}:c;\n  if(!g.drawn) g.drawn=shown; if(g.drawnList) g.drawnList.push(shown);\n  g.seen[c.dz]=g.seen[c.dz]===true||!unknown;\n  if(unknown) pushLog(g,`An unknown infection entered. Nobody yet knows what it is.`,"big");\n  else pushLog(g,`Infection: <b>${c.dz}</b> entered via the ${ROUTES[c.lane].name}.`,"big"); }\nfunction nameOutbreak(g,r,how){ r.named=true; r.namedTurn=g.turn; r.namedHow=how; g.invaders.forEach(iv=>{ if(iv.unseen && iv.disease===r.dz){ delete iv.unseen; delete iv.unknown; } }); g.seen[r.dz]=true; pushLog(g,`The infection has been identified: <b>${r.dz}</b>.`,"good"); }\nfunction responseAtDraw(g,o,r){ if(!r.named && r.labTurn!==undefined && g.turn>r.labTurn) nameOutbreak(g,r,"lab"); else if(!r.named && g.turn>=r.nameBy) nameOutbreak(g,r,"time");\n  if(r.traceStop===g.turn && !o.events.some(e=>e.kind==="stop"&&e.dz===r.dz&&e.turn<=g.turn)) pushLog(g,`<b>${r.dz}</b> no longer arrives: the chain of infection has been cut.`,"good"); }\nfunction outbreakMeasure(g,a){ const r=g.outbreak&&g.outbreak.response; if(!r) return err("There is no outbreak to respond to.");\n  const pay=n=>{ if(apNow(g)<n) return err("Not enough Action Points."); if(n>0) spendAP(g,g._actingPid,n); return null; };\n  if(a.action==="outbreakGuess"){ const s=a.suspect; if(r.named) return err("That has been done already."); if(!r.suspects.includes(s)||r.ruledOut.includes(s)) return err("That is not one of the suspects."); if(r.guessedTurn===g.turn) return err("You have guessed this turn. You may guess again next turn.");\n    const no=pay(r.cost.guess); if(no) return no; r.guessedTurn=g.turn; if(s===r.answer) nameOutbreak(g,r,"guess"); else { r.ruledOut.push(s); pushLog(g,`That is not it. You may guess again next turn.`,"bad"); } return ok(); }\n  if(a.action==="outbreakLab"){ if(r.named||r.labTurn!==undefined) return err("That has been done already."); const no=pay(r.cost.lab); if(no) return no; r.labTurn=g.turn; pushLog(g,`Samples are on their way to the lab. The answer comes next turn.`,"good"); return ok(); }\n  if(a.action==="outbreakProtect"){ if(!r.named) return err("Name the germ first."); if(r.protected) return err("That has been done already."); const no=pay(r.cost.protect); if(no) return no; r.protected=true; pushLog(g,`The hospital is protected: fewer people catch it from here.`,"good"); return ok(); }\n  if(!r.named) return err("Name the germ first."); if(r.traceStop!==undefined) return err("That has been done already."); const no=pay(r.cost.trace); if(no) return no; r.traceStop=g.turn+r.traceAfter; pushLog(g,`Contacts are being traced and kept apart: <b>${r.dz}</b> stops arriving in ${r.traceAfter} turns.`,"good"); return ok(); }\nfunction revealBySight(g){',
  },
  {
    queue: 'Q50',
    name: "the lab's answer, naming in time, and contacts traced, as the turn's draw begins; then the arrival on top",
    find: '        else pushLog(g,`<b>${e.dz}</b> no longer arrives: the chain of infection has been cut.`,"good"); }\n      // the novel pathogen',
    replace:
      '        else pushLog(g,`<b>${e.dz}</b> no longer arrives: the chain of infection has been cut.`,"good"); }\n      if(g.outbreak && g.outbreak.response) responseAtDraw(g,g.outbreak,g.outbreak.response);\n      if(g.outbreak && !written) for(const a of g.outbreak.arrivals) if(a.onTop) arriveOnTop(g,a);\n      // the novel pathogen',
  },
  {
    queue: 'Q50',
    name: "an arrival on top takes no slot of the turn's draw",
    find: '          for(const a of g.outbreak.arrivals){ if(g.outbreak.events.some(',
    replace:
      '          for(const a of g.outbreak.arrivals){ if(a.onTop) continue; if(g.outbreak.events.some(',
  },
  {
    queue: 'Q50',
    name: 'an infection the player must name stays unknown until the doctors name it',
    find: '        const unknown = !!g.outbreak && g.seen[c.dz]!==true && g.outbreak.events.some(e=>e.kind==="reveal"&&e.dz===c.dz&&e.turn>g.turn) && ',
    replace:
      '        const unknown = !!g.outbreak && g.seen[c.dz]!==true && (g.outbreak.response&&g.outbreak.response.dz===c.dz ? !g.outbreak.response.named : g.outbreak.events.some(e=>e.kind==="reveal"&&e.dz===c.dz&&e.turn>g.turn)) && ',
  },
  {
    queue: 'Q50',
    name: 'the four things a player may do about an outbreak',
    find: '    case "clonalSelection": {   // find',
    replace:
      '    case "outbreakGuess": case "outbreakLab": case "outbreakProtect": case "outbreakTrace": return outbreakMeasure(g,a);\n    case "clonalSelection": {   // find',
  },
  {
    queue: 'Q50',
    name: 'the Killer T-Cell needs its matching clone found first, for a germ new to the body in an outbreak',
    find: 'if(!(iv.type==="hidden"||iv.inMac||(iv.type==="malaria"&&iv.stage==="liver"))||!attackable(iv)) return false;\n',
    replace:
      'if(!(iv.type==="hidden"||iv.inMac||(iv.type==="malaria"&&iv.stage==="liver"))||!attackable(iv)) return false;\n    if(iv.novel && g.outbreak && !g.cloneFound) return false;\n',
  },
];
