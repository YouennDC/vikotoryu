// story.js: who says what. [speaker, line]. Before and after each chapter.
export const CAST = { viko: 'Viko', genzo: 'Genzo', hana: 'Hana', kuroda: 'Kuroda', ryu: 'Ryu' };
export const LINES = [
  [[
    ['hana', 'Viko, tu me reçois ? Je capte un appel de détresse, tout près d’ici.'],
    ['genzo', 'Un convoi de pionniers. Des gens dérivent dans le vide, en combinaison.'],
    ['viko', 'J’y vais. Ouvrez le hangar.'],
    ['genzo', 'Passe sur eux : ils s’accrocheront à ton vaisseau. Et ne te fais pas toucher, ils lâcheraient prise.'],
  ], [
    ['hana', 'Ils sont à bord ! L’un d’eux parle d’un coffre volé. Un coffre tiède, qui bat comme un cœur.'],
    ['genzo', 'Un œuf... Ils ont trouvé un œuf de dragon.'],
  ]],
  [[
    ['genzo', 'Autrefois, chaque pilote volait avec son dragon. Celui de ton vaisseau est l’un des derniers.'],
    ['viko', 'Et quelqu’un vole leurs œufs ?'],
    ['hana', 'J’ai retrouvé le coffre, il flotte droit devant. Mais tu n’es pas seul à l’avoir vu.'],
    ['genzo', 'Je déploie une barrière autour de lui. Rien ne doit la franchir.'],
  ], [
    ['kuroda', 'Rends-moi cet œuf, petit pilote. Mes machines ont faim.'],
    ['viko', 'Qui êtes-vous ?'],
    ['kuroda', 'Kuroda. Et l’étoile noire, là-haut, est à moi.'],
  ]],
  [[
    ['hana', 'La station Kuroboshi bloque la route. Deux gardiens la protègent : les jumeaux Kagami.'],
    ['hana', 'Méfie-toi : Kuroda a repeint ses machines, et il leur a appris d’autres attaques.'],
    ['genzo', 'Quand l’un tombe, l’autre devient fou. Garde ton dragon pour ce moment.'],
    ['viko', 'Compris, papa.'],
  ], [
    ['hana', 'La station s’effondre ! Dans ses archives, il est question d’une serre, au fond de la jungle.'],
    ['genzo', 'Une serre à dragons. Kuroda y fait pousser quelque chose.'],
  ]],
  [[
    ['hana', 'Les machines de Kuroda ont vidé les villages du fleuve. Les enfants se cachent dans les arbres.'],
    ['viko', 'Combien sont-ils ?'],
    ['hana', 'Assez pour que tu te dépêches. Des drones les enlèvent un par un.'],
    ['genzo', 'Vise les pinces avant qu’elles ne remontent.'],
  ], [
    ['viko', 'Papa, l’œuf a bougé ! Il est tout chaud.'],
    ['genzo', 'Il t’écoute. Parle-lui, même pour ne rien dire. Je faisais pareil avec toi.'],
  ]],
  [[
    ['genzo', 'Kaeru garde le marais. Il saute là où tu es, jamais là où tu vas.'],
    ['hana', 'Ensuite, il faudra traverser les spores avec l’œuf. Je prépare la barrière.'],
  ], [
    ['kuroda', 'Tu te bats bien. Ton père aussi, avant de perdre son dragon.'],
    ['viko', 'Papa ? C’est vrai ?'],
    ['genzo', 'Plus tard, Viko. Regarde devant toi.'],
  ]],
  [[
    ['genzo', 'Elle s’appelait Hoshi. Kuroda me l’a prise, et j’ai cessé de voler.'],
    ['viko', 'Alors on va voler pour elle.'],
    ['hana', 'La reine Dokubana est juste derrière la gorge. Tant que ses têtes vivent, rien ne la blesse.'],
  ], [
    ['hana', 'La jungle respire à nouveau ! Mais les autres œufs sont partis vers la ville, par le rail.'],
    ['viko', 'Alors, direction la ville.'],
  ]],
  [[
    ['hana', 'Kuroda a coupé le courant des bas quartiers. Les gens sont coincés sur les toits, sous la pluie.'],
    ['genzo', 'Méfie-toi des rayons. D’abord une ligne fine, ensuite la foudre : bouge entre les deux.'],
    ['viko', 'Je les ramène tous.'],
  ], [
    ['hana', 'Une vieille dame t’a laissé son parapluie. Elle dit que la pluie finit toujours par s’arrêter.'],
  ]],
  [[
    ['genzo', 'Karakasa. Ouverte, elle ne craint rien. Fermée, elle plonge : c’est là qu’il faut frapper.'],
    ['hana', 'Viko, la coquille se fissure ! Il va éclore. Il faut tenir encore un peu.'],
  ], [
    ['kuroda', 'Un dragon qui naît de son plein gré... Je le croyais impossible. Apporte-le-moi.'],
    ['viko', 'Venez donc le chercher.'],
  ]],
  [[
    ['hana', 'L’express Tetsuja quitte la gare, avec tous les œufs à bord !'],
    ['genzo', 'Il suit ses rails. Regarde la voie qui s’allume, et quitte-la.'],
    ['viko', 'Papa... tu viens avec moi ?'],
    ['genzo', 'Je suis déjà là. Vole.'],
  ], [
    ['hana', 'Le train s’arrête ! Les œufs sont sauvés. Tous !'],
    ['genzo', 'Viko, l’œuf. Regarde.'],
    ['ryu', 'Rrrou ?'],
    ['viko', 'Bonjour, toi. Je vais t’appeler Ryu.'],
    ['genzo', 'Viko et Ryu. Ça sonne bien.'],
    ['genzo', 'Attends... Tu entends, au loin ? C’est Hoshi. Elle rentre.'],
  ]],
];
// only when the whole story was finished in normal or harder: the ship that is a dragon
export const GIFT = [
  ['genzo', 'Elle se pose... Hoshi, ma belle. Tu n’as pas changé.'],
  ['viko', 'Papa, elle me regarde.'],
  ['genzo', 'Elle a choisi, Viko. Ce sera toi. Monte : à deux, vous ne ferez plus qu’un.'],
];
