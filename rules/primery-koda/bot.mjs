// БОТ СЮЖЕТА — проходит игру управлением игрока, без телепортов. Правило: ../06-rabota-ii-s-kodom/BOT_SYUZHETA.md
// choose(choices) решает в развилке: 'help' или 'obey'.
export function playStory({ story, world, circles, choose, limit = 600, dt = 1 / 30 }) {
  const report = { quests: 0, circles: 0, endings: {}, stuck: null, places: [] };
  let time = 0, quest = null, data = null, plan = null, field = null, goal = '';
  while (report.circles < circles) {
    if (story.final) {
      report.endings[story.final.key] = (report.endings[story.final.key] || 0) + 1;
      report.circles++; report.quests++;
      story.nextCircle(); quest = null;
      continue;
    }
    world.speedFactor = story.has('slow') ? 0.75 : 1;
    story.tick(dt);
    if (story.final) continue;
    if (quest !== story.state.quest) {
      if (quest !== null) report.quests++;
      quest = story.state.quest; time = 0;
    }
    if (data !== story.data) { data = story.data; plan = null; }
    const choices = story.marks.filter(mark => mark.choice);
    if (choices.length && !plan) plan = choose(choices.map(mark => mark.choice));
    const target = choices.find(mark => mark.choice === plan) || story.marks.find(mark => mark.choice !== 'help')
      || story.marks[0];
    world.input.x = world.input.y = 0;
    world.input.hit = plan === 'obey';
    if (target) {
      const key = `${Math.floor(target.x)},${Math.floor(target.y)}`;
      if (key !== goal) { goal = key; field = world.field(target); report.places.push(key); }
      const next = world.nextCell(world.hero, field) || target; // жмём джойстик к следующей клетке
      const dx = next.x - world.hero.x, dy = next.y - world.hero.y, length = Math.hypot(dx, dy) || 1;
      world.input.x = dx / length; world.input.y = dy / length;
    }
    world.step(dt);
    time += dt;
    if (time > limit) { // не «зависло», а где, что и с какими метками
      report.stuck = { circle: story.state.circle, quest, hero: { ...world.hero }, marks: story.marks };
      return report;
    }
  }
  return report;
}
