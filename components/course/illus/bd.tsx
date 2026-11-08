import type { ReactElement } from "react";
import { Arrow, Box, Dot, L, MiniTable, PathArrow, SOFT, SOLID, Svg, T, TINT, Tag, WARM, WARM_TINT } from "./primitives";

/** Bases de données relationnelles et SQL (cours « Bases de données relationnelles et langage SQL »). */
export const bdDrawings: Record<string, () => ReactElement> = {
  "sgbd-niveaux": () => (
    <Svg h={250}>
      {[
        ["Niveau utilisateur", "vues de la base via une interface (GUI) : site web, application", WARM_TINT],
        ["Niveau administrateur (logique)", "conception des tables, relations et requêtes (SQL)", TINT],
        ["Niveau physique", "disque et mémoire vive, gérés par le SGBD", SOFT],
      ].map(([title, text, c], i) => (
        <g key={title}>
          <path d={`M${30 + i * 30} ${30 + i * 70}h${420 - i * 60}l-20 56h${-(380 - i * 60)}Z`} className={c} strokeWidth={1.5} />
          <T x={240} y={56 + i * 70} b s={13.5}>{title}</T>
          <T x={240} y={74 + i * 70} s={11} c="fill-muted-foreground">{text}</T>
        </g>
      ))}
      <T x={240} y={244} s={11.5} c="fill-muted-foreground">Aucun utilisateur ne sait comment les données sont réellement stockées.</T>
    </Svg>
  ),
  "ram-disque": () => (
    <Svg h={210}>
      <Box x={30} y={30} w={170} h={130} r={14} c={TINT} />
      <T x={115} y={58} b>Mémoire RAM</T>
      <T x={115} y={78} s={12} c="fill-muted-foreground">volatile</T>
      <Tag x={60} y={100} w={110} c={SOLID}>variables, objets</Tag>
      <Arrow x1={204} y1={95} x2={276} y2={95} anim />
      <T x={240} y={86} s={11} b c="fill-primary">écrire</T>
      <Box x={280} y={30} w={170} h={130} r={14} c={WARM_TINT} />
      <T x={365} y={58} b>Disque dur</T>
      <T x={365} y={78} s={12} c="fill-muted-foreground">mémoire permanente</T>
      <Tag x={320} y={100} w={90} c={WARM}>fichiers</Tag>
      <T x={240} y={192} s={12} c="fill-muted-foreground">Ce qui n&apos;est que dans la RAM disparaît à l&apos;extinction de la machine.</T>
    </Svg>
  ),
  "arbre-playlists": () => (
    <Svg h={260}>
      <Tag x={210} y={10} w={60} c={SOLID}>Base</Tag>
      {[
        [120, "Alice", [[60, "Rock", ["Highway to Hell", "Smoke on the Water"]], [180, "Chill", ["Imagine", "Let it Be"]]]],
        [360, "Arnaud", [[300, "Jazz / Autres", ["Take Five", "Imagine"]], [420, "Rock années 70", ["Highway to Hell", "Imagine"]]]],
      ].map(([x, user, lists]) => (
        <g key={user as string}>
          <L x1={240} y1={34} x2={x as number} y2={66} c="stroke-foreground/40" />
          <Tag x={(x as number) - 40} y={66} w={80} c={TINT}>{user as string}</Tag>
          {(lists as [number, string, string[]][]).map(([lx, title, songs]) => (
            <g key={title}>
              <L x1={x as number} y1={90} x2={lx} y2={124} c="stroke-foreground/40" />
              <T x={lx} y={138} b s={12}>{title}</T>
              {songs.map((song, k) => {
                const dup = song === "Imagine" || song === "Highway to Hell";
                return (
                  <g key={song}>
                    {k === 0 && <L x1={lx} y1={145} x2={lx} y2={160} c="stroke-foreground/30" />}
                    <T x={lx} y={178 + k * 18} s={10.5} b={dup} c={dup ? "fill-highlight" : "fill-foreground"}>{song}</T>
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      ))}
      <T x={240} y={244} s={11.5} c="fill-muted-foreground">En orange : les titres stockés plusieurs fois. La donnée est redondante.</T>
    </Svg>
  ),
  "relationnel-playlists": () => (
    <Svg h={364}>
      <MiniTable x={10} y={8} title="Playlist" columns={["id_playlist", "titre", "id_utilisateur"]} widths={[80, 100, 96]} pk={[0]} fk={[2]} rows={[[1, "Rock", 1], [2, "Chill", 1], [3, "Jazz / Autres", 2], [4, "Rock années 70", 2]]} s={10.5} />
      <MiniTable x={322} y={8} title="Utilisateur" columns={["id_utilisateur", "nom"]} widths={[96, 56]} pk={[0]} rows={[[1, "Alice"], [2, "Arnaud"]]} s={10.5} />
      <PathArrow points={[[286, 44], [300, 44], [300, 52], [320, 52]]} />
      <MiniTable x={10} y={146} title="Contenir" columns={["id_playlist", "id_morceau"]} widths={[80, 76]} pk={[0, 1]} fk={[0, 1]} rows={[[1, 1], [1, 2], [2, 3], [2, 4], [3, 5], [3, 3], [4, 1], [4, 3]]} s={10} />
      <MiniTable x={250} y={146} title="Morceau" columns={["id_morceau", "titre"]} widths={[76, 140]} pk={[0]} rows={[[1, "Highway to Hell"], [2, "Smoke on the Water"], [3, "Imagine"], [4, "Let it Be"], [5, "Take Five"]]} s={10.5} />
      <Arrow x1={50} y1={166} x2={50} y2={130} />
      <PathArrow points={[[168, 184], [210, 184], [210, 186], [248, 186]]} />
      <T x={240} y={356} s={11} c="fill-muted-foreground">Clé primaire soulignée, clé étrangère en pointillés.</T>
    </Svg>
  ),
  "anatomie-table": () => (
    <Svg h={250}>
      <MiniTable x={80} y={40} columns={["id_playlist", "titre", "id_utilisateur"]} widths={[100, 130, 110]} pk={[0]} fk={[2]} rows={[[1, "Rock", 1], [2, "Chill", 1], [3, "Jazz / Autres", 2], [4, "Rock années 70", 2]]} highlightRows={[1]} highlightCols={[1]} s={12} />
      <T x={250} y={24} b>Table (relation) Playlist</T>
      <PathArrow points={[[440, 110], [416, 110]]} c="highlight" />
      <T x={444} y={106} a="start" s={11.5} b c="fill-highlight">ligne :</T>
      <T x={444} y={121} a="start" s={11} c="fill-highlight">n-uplet</T>
      <PathArrow points={[[245, 190], [245, 172]]} c="highlight" />
      <T x={245} y={206} s={11.5} b c="fill-highlight">colonne : un attribut</T>
      <T x={240} y={232} s={11.5} c="fill-muted-foreground">Degré = 3 attributs. Domaine de titre : chaînes ; de id_utilisateur : entiers.</T>
    </Svg>
  ),
  cles: () => (
    <Svg h={240}>
      <MiniTable x={14} y={20} title="Playlist" columns={["id_playlist", "titre", "id_utilisateur"]} widths={[86, 110, 100]} pk={[0]} fk={[2]} rows={[[1, "Rock", 1], [2, "Chill", 1], [3, "Jazz / Autres", 2]]} highlightCols={[2]} s={11} />
      <MiniTable x={330} y={20} title="Utilisateur" columns={["id_utilisateur", "nom"]} widths={[90, 50]} pk={[0]} rows={[[1, "Alice"], [2, "Arnaud"]]} highlightCols={[0]} s={11} />
      <PathArrow points={[[262, 112], [262, 140], [375, 140], [375, 98]]} c="highlight" />
      <T x={150} y={176} s={12} b c="fill-primary">Clé étrangère</T>
      <T x={150} y={194} s={11} c="fill-muted-foreground">référence une clé primaire d&apos;une autre table</T>
      <T x={400} y={176} s={12} b c="fill-highlight">Clé primaire</T>
      <T x={400} y={194} s={11} c="fill-muted-foreground">unique et jamais NULL</T>
      <T x={240} y={228} s={11.5} c="fill-muted-foreground">Contrainte référentielle : chaque id_utilisateur de Playlist doit exister dans Utilisateur.</T>
    </Svg>
  ),
  "schema-festival": () => (
    <Svg h={326}>
      {[
        [14, 14, 182, "Artiste", "id_artiste, nom, pays, style", SOLID],
        [280, 14, 190, "Concert", "id_concert, date, lieu, ville", SOLID],
        [14, 96, 230, "Identite", "id_identite, id_artiste, numero_secu", TINT],
        [262, 96, 194, "Participation", "id_artiste, id_concert, cachet", TINT],
        [14, 176, 258, "Billet", "id_billet, id_spectateur, id_concert, prix", TINT],
        [206, 250, 264, "Spectateur", "id_spectateur, nom, age, ville, id_parrain", WARM_TINT],
      ].map(([x, y, w, name, cols, c]) => (
        <g key={name as string}>
          <Box x={x as number} y={y as number} w={w as number} h={40} r={8} c={c as string} />
          <T x={(x as number) + 10} y={(y as number) + 17} a="start" b s={12.5} c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{name}</T>
          <T x={(x as number) + 10} y={(y as number) + 32} a="start" s={9.5} mono c={c === SOLID ? "fill-primary-foreground" : "fill-muted-foreground"}>{cols}</T>
        </g>
      ))}
      <PathArrow points={[[60, 96], [60, 56]]} />
      <PathArrow points={[[300, 96], [300, 76], [130, 76], [130, 56]]} />
      <PathArrow points={[[420, 96], [420, 56]]} />
      <PathArrow points={[[272, 196], [462, 196], [462, 56]]} />
      <PathArrow points={[[150, 216], [150, 232], [320, 232], [320, 248]]} />
      <PathArrow points={[[470, 282], [477, 282], [477, 238], [440, 238], [440, 248]]} c="highlight" />
      <T x={434} y={245} a="end" s={9.5} c="fill-highlight">id_parrain</T>
      <T x={240} y={316} s={10.5} c="fill-muted-foreground">Les flèches vont de chaque clé étrangère vers la clé primaire qu&apos;elle référence.</T>
    </Svg>
  ),
  "langage-vers-sql": () => (
    <Svg h={220}>
      {[
        ["Langage courant", "« les titres des playlists d'Alice ? »", SOFT],
        ["Calcul relationnel", "∃, ∀, ∧, ∨, ∈ : déclaratif", TINT],
        ["Algèbre relationnelle", "π, σ, ⋈ : procédural", WARM_TINT],
        ["SQL", "SELECT … FROM … WHERE", SOLID],
      ].map(([title, text, c], i) => (
        <g key={title}>
          <Box x={14 + i * 118} y={50} w={108} h={96} r={12} c={c} />
          <T x={68 + i * 118} y={84} b s={12} c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{title.split(" ")[0]}</T>
          <T x={68 + i * 118} y={100} b s={12} c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{title.split(" ").slice(1).join(" ")}</T>
          {i < 3 && <Arrow x1={124 + i * 118} y1={98} x2={130 + i * 118} y2={98} />}
          <foreignObject x={18 + i * 118} y={108} width={100} height={36}>
            <p style={{ fontSize: 9.5, lineHeight: 1.2, textAlign: "center", margin: 0 }} className={c === SOLID ? "text-primary-foreground" : "text-muted-foreground"}>
              {text}
            </p>
          </foreignObject>
        </g>
      ))}
      <T x={240} y={30} b s={13.5}>Trois langages équivalents (théorème de Codd, 1970)</T>
      <T x={240} y={180} s={11.5} c="fill-muted-foreground">On formule la question, puis on la décompose</T>
      <T x={240} y={198} s={11.5} c="fill-muted-foreground">en opérations élémentaires, que le SGBD exécute.</T>
    </Svg>
  ),
  "selection-projection": () => (
    <Svg h={262}>
      <T x={120} y={20} b c="fill-highlight">Sélection σ : des lignes</T>
      <MiniTable x={20} y={30} columns={["nom", "pays", "style"]} widths={[70, 70, 60]} rows={[["Aya", "France", "pop"], ["Stromae", "Belgique", "pop"], ["Orelsan", "France", "rap"], ["Coldplay", "UK", "rock"]]} highlightRows={[0, 2]} dimRows={[1, 3]} s={11} />
      <T x={120} y={168} s={11.5} mono>σ pays = &apos;France&apos;</T>
      <T x={120} y={186} s={11.5} mono b c="fill-highlight">WHERE pays = &apos;France&apos;</T>
      <T x={360} y={20} b c="fill-primary">Projection π : des colonnes</T>
      <MiniTable x={260} y={30} columns={["nom", "pays", "style"]} widths={[70, 70, 60]} rows={[["Aya", "France", "pop"], ["Stromae", "Belgique", "pop"], ["Orelsan", "France", "rap"], ["Coldplay", "UK", "rock"]]} highlightCols={[0, 2]} s={11} />
      <T x={360} y={168} s={11.5} mono>π nom, style</T>
      <T x={360} y={186} s={11.5} mono b c="fill-primary">SELECT nom, style</T>
      <T x={240} y={226} s={11.5} mono c="fill-muted-foreground">SELECT nom, style FROM Artiste WHERE pays = &apos;France&apos;</T>
      <T x={240} y={248} s={11.5} mono c="fill-muted-foreground">≡ π nom,style(σ pays=&apos;France&apos;(Artiste))</T>
    </Svg>
  ),
  "algebre-composition": () => (
    <Svg h={266}>
      <MiniTable x={10} y={20} title="Utilisateur" columns={["id_u", "nom"]} widths={[40, 56]} rows={[[1, "Alice"], [2, "Arnaud"]]} s={10.5} />
      <MiniTable x={10} y={110} title="Playlist" columns={["id_p", "titre", "id_u"]} widths={[36, 86, 36]} rows={[[1, "Rock", 1], [2, "Chill", 1], [3, "Jazz", 2]]} s={10.5} />
      <circle cx={196} cy={110} r={18} className={TINT} strokeWidth={1.5} />
      <T x={196} y={116} b s={16}>⋈</T>
      <Arrow x1={110} y1={60} x2={180} y2={100} />
      <Arrow x1={170} y1={140} x2={182} y2={124} />
      <Arrow x1={216} y1={110} x2={250} y2={110} />
      <circle cx={270} cy={110} r={18} className={WARM_TINT} strokeWidth={1.5} />
      <T x={270} y={116} b s={16}>σ</T>
      <T x={270} y={150} s={10} mono>nom=&apos;Alice&apos;</T>
      <Arrow x1={290} y1={110} x2={322} y2={110} />
      <circle cx={342} cy={110} r={18} className={SOLID} strokeWidth={1.5} />
      <T x={342} y={116} b s={16} c="fill-primary-foreground">π</T>
      <T x={342} y={150} s={10} mono>titre</T>
      <Arrow x1={362} y1={110} x2={392} y2={110} />
      <MiniTable x={396} y={70} columns={["titre"]} widths={[70]} rows={[["Rock"], ["Chill"]]} s={11} />
      <T x={240} y={232} s={12.5} mono b>π titre(σ nom=&apos;Alice&apos;(Utilisateur ⋈ Playlist))</T>
      <T x={240} y={256} s={11.5} c="fill-muted-foreground">On lit de l&apos;intérieur vers l&apos;extérieur : jointure, puis sélection, puis projection.</T>
    </Svg>
  ),
  "select-anatomie": () => (
    <Svg h={266}>
      {[
        ["SELECT DISTINCT style AS genre", "colonnes affichées (projection),|sans doublons, renommées", "primary"],
        ["FROM Artiste", "table interrogée", "foreground"],
        ["WHERE pays = 'France'", "filtre des lignes (sélection)", "highlight"],
        ["ORDER BY genre", "tri : ASC par défaut,|DESC pour décroissant", "success"],
        ["LIMIT 5 OFFSET 2;", "nombre de lignes, après|en avoir sauté 2", "foreground"],
      ].map(([code, text, c], i) => (
        <g key={code}>
          <Box x={20} y={20 + i * 46} w={230} h={36} r={6} c="fill-ink stroke-ink-soft" />
          <T x={30} y={43 + i * 46} a="start" mono s={11.5} b c={c === "foreground" ? "fill-ink-foreground" : c === "primary" ? "fill-[hsl(var(--code-kw))]" : c === "highlight" ? "fill-[hsl(var(--code-op))]" : "fill-[hsl(var(--code-str))]"}>{code}</T>
          <L x1={254} y1={38 + i * 46} x2={270} y2={38 + i * 46} c="stroke-highlight" />
          {text.includes("|") ? (
            <>
              <T x={276} y={35 + i * 46} a="start" s={11}>{text.split("|")[0]}</T>
              <T x={276} y={50 + i * 46} a="start" s={11}>{text.split("|")[1]}</T>
            </>
          ) : (
            <T x={276} y={42 + i * 46} a="start" s={11}>{text}</T>
          )}
        </g>
      ))}
      <T x={240} y={258} s={11.5} c="fill-muted-foreground">Les clauses facultatives peuvent manquer, mais leur ordre est toujours celui-ci.</T>
    </Svg>
  ),
  "produit-cartesien": () => (
    <Svg h={230}>
      <MiniTable x={20} y={20} title="Concert" columns={["id", "ville"]} widths={[30, 70]} rows={[[1, "Paris"], [2, "Bordeaux"]]} s={11} />
      <T x={150} y={70} b s={20}>×</T>
      <MiniTable x={180} y={20} title="Spectateur" columns={["nom", "ville"]} widths={[56, 70]} rows={[["Alice", "Paris"], ["Bob", "Lyon"], ["Chloé", "Bordeaux"]]} s={11} />
      <T x={330} y={70} b s={20}>=</T>
      <MiniTable x={350} y={8} title="2 × 3 = 6 lignes" columns={["id", "nom"]} widths={[30, 70]} rows={[[1, "Alice"], [1, "Bob"], [1, "Chloé"], [2, "Alice"], [2, "Bob"], [2, "Chloé"]]} s={10.5} />
      <T x={240} y={206} s={12} c="fill-muted-foreground">Sans condition, chaque ligne est associée à chaque ligne : toutes les combinaisons.</T>
    </Svg>
  ),
  jointure: () => (
    <Svg h={270}>
      <MiniTable x={10} y={14} title="Artiste a" columns={["id_artiste", "nom"]} widths={[70, 90]} pk={[0]} rows={[[1, "Aya Nakamura"], [2, "Stromae"], [8, "David Guetta"]]} highlightCols={[0]} s={11} />
      <MiniTable x={250} y={14} title="Participation p" columns={["id_artiste", "id_concert", "cachet"]} widths={[70, 70, 70]} fk={[0]} rows={[[1, 1, 30000], [2, 1, 45000], [8, 1, 70000], [8, 4, 65000]]} highlightCols={[0]} s={11} />
      <PathArrow points={[[46, 124], [46, 140], [286, 140], [286, 130]]} c="highlight" />
      <T x={166} y={158} s={11.5} mono b c="fill-highlight">ON a.id_artiste = p.id_artiste</T>
      <MiniTable x={110} y={168} columns={["nom", "id_concert", "cachet"]} widths={[110, 80, 70]} rows={[["Aya Nakamura", 1, 30000], ["Stromae", 1, 45000], ["David Guetta", 1, 70000], ["David Guetta", 4, 65000]]} s={11} />
    </Svg>
  ),
  "auto-jointure": () => (
    <Svg h={250}>
      <T x={240} y={20} b s={13.5}>Spectateur s1 JOIN Spectateur s2 ON s1.id_parrain = s2.id_spectateur</T>
      <MiniTable x={20} y={34} title="s1 (le filleul)" columns={["id", "nom", "ville", "id_parrain"]} widths={[30, 60, 70, 76]} fk={[3]} rows={[[1, "Alice", "Paris", 5], [3, "Chloé", "Bordeaux", 10], [5, "Emma", "Paris", 4]]} highlightCols={[3]} s={10.5} />
      <MiniTable x={290} y={34} title="s2 (le parrain)" columns={["id", "nom", "ville"]} widths={[36, 60, 76]} pk={[0]} rows={[[5, "Emma", "Paris"], [10, "Jules", "Bordeaux"], [4, "Diego", "Marseille"]]} highlightCols={[0]} s={10.5} />
      {[0, 1, 2].map((i) => (
        <PathArrow key={i} points={[[256, 86 + i * 20], [288, 86 + i * 20]]} c="highlight" />
      ))}
      <T x={240} y={170} s={12} b>Avec WHERE s1.ville = s2.ville :</T>
      <T x={240} y={192} s={12} mono>Alice (Paris) — parrain Emma (Paris)</T>
      <T x={240} y={210} s={12} mono>Chloé (Bordeaux) — parrain Jules (Bordeaux)</T>
      <T x={240} y={238} s={11.5} c="fill-muted-foreground">La même table, sous deux alias : chaque copie joue un rôle différent.</T>
    </Svg>
  ),
  "index-arbre": () => (
    <Svg h={230}>
      <Box x={200} y={14} w={80} h={30} r={6} c={SOLID} />
      <T x={240} y={34} b mono c="fill-primary-foreground">5 | 9</T>
      {[
        [60, "1 | 3"],
        [200, "6 | 7"],
        [340, "10 | 12"],
      ].map(([x, label], i) => (
        <g key={label as string}>
          <L x1={220 + i * 20} y1={44} x2={(x as number) + 40} y2={84} />
          <Box x={x as number} y={84} w={80} h={30} r={6} c={TINT} />
          <T x={(x as number) + 40} y={104} mono b>{label}</T>
        </g>
      ))}
      <path d="M240 44 L240 84" className="stroke-highlight" strokeWidth={3} />
      <Box x={200} y={84} w={80} h={30} r={6} c={WARM} />
      <T x={240} y={104} mono b c="fill-highlight-foreground">6 | 7</T>
      <T x={240} y={150} s={12.5}>Chercher 7 : deux nœuds lus au lieu de toute la table.</T>
      <T x={240} y={176} s={12}>Arbre B+ : recherche en O(log n), et parcours dans l&apos;ordre.</T>
      <T x={240} y={200} s={12}>Table de hachage : accès en O(1) en moyenne, égalités seulement.</T>
      <T x={240} y={222} s={11} c="fill-muted-foreground">Une jointure sur des colonnes non indexées compare tout : O(n × m).</T>
    </Svg>
  ),
  ensembles: () => (
    <Svg h={228}>
      {[
        ["UNION", "∪", "toutes les villes,|sans doublons"],
        ["INTERSECT", "∩", "les villes présentes|des deux côtés"],
        ["EXCEPT", "\\", "villes de spectateurs|sans concert"],
      ].map(([name, symbol, text], i) => {
        const cx = 80 + i * 160;
        const id = `clip-${name}`;
        return (
          <g key={name}>
            <defs>
              <clipPath id={id}>
                <circle cx={cx + 18} cy={90} r={46} />
              </clipPath>
            </defs>
            {i === 0 && (
              <>
                <circle cx={cx - 18} cy={90} r={46} className="fill-primary/40" />
                <circle cx={cx + 18} cy={90} r={46} className="fill-primary/40" />
              </>
            )}
            {i === 1 && <circle cx={cx - 18} cy={90} r={46} clipPath={`url(#${id})`} className="fill-highlight/60" />}
            {i === 2 && (
              <>
                <circle cx={cx - 18} cy={90} r={46} className="fill-primary/45" />
                <circle cx={cx + 18} cy={90} r={46} className="fill-card" />
              </>
            )}
            <circle cx={cx - 18} cy={90} r={46} className="fill-none stroke-foreground/50" strokeWidth={1.5} />
            <circle cx={cx + 18} cy={90} r={46} className="fill-none stroke-foreground/50" strokeWidth={1.5} />
            <T x={cx - 40} y={40} s={10} c="fill-muted-foreground">Spectateur</T>
            <T x={cx + 42} y={40} s={10} c="fill-muted-foreground">Concert</T>
            <T x={cx} y={162} b mono>{name}</T>
            <T x={cx} y={182} s={16} b>{symbol}</T>
            <T x={cx} y={204} s={11} c="fill-muted-foreground">{text.split("|")[0]}</T>
            <T x={cx} y={219} s={11} c="fill-muted-foreground">{text.split("|")[1]}</T>
          </g>
        );
      })}
    </Svg>
  ),
  "group-by": () => (
    <Svg h={250}>
      <MiniTable x={8} y={20} title="Concert" columns={["id", "ville"]} widths={[30, 76]} rows={[[1, "Paris"], [6, "Paris"], [2, "Bordeaux"], [8, "Bordeaux"], [4, "Lyon"], [7, "Lyon"]]} highlightRows={[0, 1, 4, 5]} s={11} />
      <Arrow x1={124} y1={104} x2={194} y2={104} anim />
      <T x={158} y={82} s={10.5} b mono c="fill-primary">GROUP BY</T>
      <T x={158} y={96} s={10.5} b mono c="fill-primary">ville</T>
      {[
        ["Paris", 2, TINT],
        ["Bordeaux", 2, SOFT],
        ["Lyon", 2, TINT],
      ].map(([ville, n, c], i) => (
        <g key={ville as string}>
          <Box x={200} y={30 + i * 56} w={110} h={46} r={10} c={c as string} />
          <T x={255} y={52 + i * 56} b s={12.5}>{ville}</T>
          <T x={255} y={68 + i * 56} s={10.5} c="fill-muted-foreground">{n} lignes cachées</T>
          <Arrow x1={312} y1={53 + i * 56} x2={340} y2={53 + i * 56} />
          <Box x={342} y={36 + i * 56} w={120} h={34} r={8} c={WARM_TINT} />
          <T x={402} y={58 + i * 56} mono s={12} b>COUNT(*) = {n}</T>
        </g>
      ))}
      <T x={240} y={232} s={11.5} c="fill-muted-foreground">Une ligne par groupe ; la fonction d&apos;agrégation résume chaque groupe.</T>
    </Svg>
  ),
  "where-having": () => (
    <Svg h={230}>
      {[
        ["FROM / JOIN", "table de travail", SOFT],
        ["WHERE", "filtre les lignes", WARM_TINT],
        ["GROUP BY", "forme les groupes", TINT],
        ["HAVING", "filtre les groupes", WARM_TINT],
        ["SELECT", "calcule les colonnes", TINT],
        ["ORDER BY", "trie", SOFT],
      ].map(([clause, text, c], i) => (
        <g key={clause}>
          <Box x={10 + i * 78} y={50} w={70} h={76} r={10} c={c} />
          <T x={45 + i * 78} y={42} b s={13} c="fill-primary">{i + 1}</T>
          <T x={45 + i * 78} y={82} mono b s={clause.length > 8 ? 9.5 : 11}>{clause}</T>
          <T x={45 + i * 78} y={102} s={9.5} c="fill-muted-foreground">{text.split(" ")[0]}</T>
          <T x={45 + i * 78} y={115} s={9.5} c="fill-muted-foreground">{text.split(" ").slice(1).join(" ")}</T>
          {i < 5 && <Arrow x1={80 + i * 78} y1={88} x2={88 + i * 78} y2={88} />}
        </g>
      ))}
      <Tag x={10} y={150} w={222} s={12} c={WARM_TINT}>WHERE : avant, sur les lignes</Tag>
      <Tag x={248} y={150} w={222} s={12} c={WARM_TINT}>HAVING : après, sur les groupes</Tag>
      <T x={240} y={204} s={11.5} c="fill-muted-foreground">Un agrégat (SUM, AVG…) n&apos;existe qu&apos;après GROUP BY : on ne peut le filtrer qu&apos;avec HAVING.</T>
    </Svg>
  ),
  "mcd-festival": () => (
    <Svg h={326}>
      {[
        [20, 20, "Artiste", "id_artiste, nom, style"],
        [320, 20, "Concert", "id_concert, date, ville"],
        [20, 200, "Identité", "id_identité, numéro_sécu"],
        [320, 200, "Spectateur", "id_spectateur, nom, âge"],
      ].map(([x, y, name, attrs]) => (
        <g key={name as string}>
          <Box x={x as number} y={y as number} w={130} h={56} r={4} c={TINT} />
          <rect x={x as number} y={y as number} width={130} height={22} className="fill-primary" />
          <T x={(x as number) + 65} y={(y as number) + 16} b s={12.5} c="fill-primary-foreground">{name}</T>
          <T x={(x as number) + 65} y={(y as number) + 42} s={9} c="fill-muted-foreground">{attrs}</T>
        </g>
      ))}
      <ellipse cx={240} cy={48} rx={56} ry={22} className={WARM_TINT} strokeWidth={1.5} />
      <T x={240} y={46} b s={11.5}>participe</T>
      <T x={240} y={60} s={9.5} c="fill-muted-foreground">cachet</T>
      <L x1={150} y1={48} x2={184} y2={48} />
      <L x1={296} y1={48} x2={320} y2={48} />
      <T x={166} y={40} s={11} b c="fill-highlight">0,n</T>
      <T x={308} y={40} s={11} b c="fill-highlight">1,n</T>
      <ellipse cx={85} cy={142} rx={42} ry={20} className={WARM_TINT} strokeWidth={1.5} />
      <T x={85} y={146} b s={11.5}>possède</T>
      <L x1={85} y1={76} x2={85} y2={122} />
      <L x1={85} y1={162} x2={85} y2={200} />
      <T x={100} y={104} s={11} b c="fill-highlight">1,1</T>
      <T x={100} y={186} s={11} b c="fill-highlight">1,1</T>
      <ellipse cx={385} cy={142} rx={42} ry={20} className={WARM_TINT} strokeWidth={1.5} />
      <T x={385} y={146} b s={11.5}>assiste</T>
      <L x1={385} y1={76} x2={385} y2={122} />
      <L x1={385} y1={162} x2={385} y2={200} />
      <T x={400} y={104} s={11} b c="fill-highlight">0,n</T>
      <T x={400} y={186} s={11} b c="fill-highlight">0,n</T>
      <path d="M450 228 h18 v52 h-82 v-24" className="fill-none stroke-primary" strokeWidth={1.5} />
      <ellipse cx={427} cy={280} rx={38} ry={14} className="fill-card" />
      <ellipse cx={427} cy={280} rx={38} ry={14} className={WARM_TINT} strokeWidth={1.5} />
      <T x={427} y={284} b s={11}>parraine</T>
      <T x={455} y={221} a="start" s={10} b c="fill-highlight">0,n</T>
      <T x={374} y={272} s={10} b c="fill-highlight">0,1</T>
      <T x={240} y={318} s={10.5} c="fill-muted-foreground">Convention Merise : la cardinalité se lit du côté de l&apos;entité concernée.</T>
    </Svg>
  ),
  cardinalites: () => (
    <Svg h={258}>
      {[
        ["Merise", "Ville", "(0,n)", "se déroule", "(1,1)", "Concert"],
        ["Chen", "Ville", "(1,1)", "se déroule", "(0,n)", "Concert"],
        ["UML", "Ville", "1", "", "0..*", "Concert"],
      ].map(([conv, a, ca, verb, cb, b], i) => (
        <g key={conv}>
          <T x={40} y={46 + i * 70} a="start" b s={13} c="fill-primary">{conv}</T>
          <Box x={120} y={26 + i * 70} w={80} h={34} r={4} c={TINT} />
          <T x={160} y={48 + i * 70} b s={12.5}>{a}</T>
          <L x1={200} y1={43 + i * 70} x2={380} y2={43 + i * 70} />
          {verb && (
            <>
              <ellipse cx={290} cy={43 + i * 70} rx={46} ry={15} className="fill-card" />
              <ellipse cx={290} cy={43 + i * 70} rx={46} ry={15} className={WARM_TINT} strokeWidth={1.5} />
              <T x={290} y={47 + i * 70} s={11} b>{verb}</T>
            </>
          )}
          <T x={222} y={34 + i * 70} s={11.5} b c="fill-highlight">{ca}</T>
          <T x={356} y={34 + i * 70} s={11.5} b c="fill-highlight">{cb}</T>
          <Box x={380} y={26 + i * 70} w={80} h={34} r={4} c={TINT} />
          <T x={420} y={48 + i * 70} b s={12.5}>{b}</T>
        </g>
      ))}
      <T x={240} y={232} s={11.5} c="fill-muted-foreground">Même sens dans les trois cas : une ville accueille 0 à n concerts,</T>
      <T x={240} y={250} s={11.5} c="fill-muted-foreground">un concert a lieu dans une seule ville.</T>
    </Svg>
  ),
  "classes-associations": () => (
    <Svg h={250}>
      {[
        ["1 – 1", "Artiste – Identité", [[0, 0], [1, 1], [2, 2]]],
        ["1 – *", "Spectateur – Billet", [[0, 0], [0, 1], [1, 2]]],
        ["* – *", "Spectateur – Concert", [[0, 0], [0, 1], [1, 1], [2, 2], [1, 0]]],
      ].map(([title, example, links], i) => {
        const x = 20 + i * 156;
        return (
          <g key={title as string}>
            <T x={x + 66} y={22} b s={15} c="fill-primary">{title as string}</T>
            <T x={x + 66} y={40} s={10.5} c="fill-muted-foreground">{example as string}</T>
            <Box x={x} y={54} w={40} h={150} r={18} c={SOFT} />
            <Box x={x + 92} y={54} w={40} h={150} r={18} c={SOFT} />
            {[0, 1, 2].map((k) => (
              <g key={k}>
                <Dot x={x + 20} y={84 + k * 44} r={6} />
                <Dot x={x + 112} y={84 + k * 44} r={6} c={WARM} />
              </g>
            ))}
            {(links as number[][]).map(([a, b], k) => (
              <L key={k} x1={x + 26} y1={84 + a * 44} x2={x + 106} y2={84 + b * 44} c="stroke-foreground/60" />
            ))}
          </g>
        );
      })}
      <T x={240} y={234} s={11.5} c="fill-muted-foreground">En SQL, une association * – * passe toujours par une table de liaison.</T>
    </Svg>
  ),
  "table-liaison": () => (
    <Svg h={270}>
      <MiniTable x={6} y={10} title="Spectateur" columns={["id_spectateur", "nom"]} widths={[90, 52]} pk={[0]} rows={[[1, "Alice"], [4, "Diego"], [8, "Hugo"]]} s={10.5} />
      <MiniTable x={156} y={10} title="Billet (table de liaison)" columns={["id_billet", "id_spectateur", "id_concert"]} widths={[60, 92, 78]} pk={[0]} fk={[1, 2]} rows={[[1, 1, 1], [3, 1, 6], [9, 8, 9], [15, 4, 9]]} highlightCols={[1, 2]} s={10.5} />
      <MiniTable x={394} y={10} title="Concert" columns={["id_concert"]} widths={[80]} pk={[0]} rows={[[1], [6], [9]]} s={10.5} />
      <Tag x={6} y={152} w={160} s={12} c={TINT}>1 – * côté Spectateur</Tag>
      <Tag x={316} y={152} w={158} s={12} c={TINT}>* – 1 côté Concert</Tag>
      <PathArrow points={[[166, 164], [262, 164], [262, 134]]} />
      <PathArrow points={[[347, 152], [347, 134]]} />
      <T x={240} y={204} s={12} b>Un spectateur (1) a plusieurs billets (concerts 1 et 6).</T>
      <T x={240} y={224} s={12} b>Un concert (9) accueille plusieurs spectateurs (4 et 8).</T>
      <T x={240} y={252} s={11.5} c="fill-muted-foreground">Clés primaires uniques ; les clés étrangères de Billet se répètent.</T>
    </Svg>
  ),
};

export const bdKeys = Object.keys(bdDrawings);
