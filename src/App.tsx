import { Generator } from './generator/Generator'
import { Studio } from './exam/Studio'
import { Practice, useProgress } from './Practice'
import ImportQuestion from './ImportQuestion'
import { Comparison } from './Comparison'
import {
  generate,
  code,
  coaching,
  focusFor,
  freshSeed,
  type Challenge,
} from './engine/practice'
import type { Draft } from './engine/prompt'
import Walkthrough from './Walkthrough'
import { useState, useEffect } from 'react'
import { exercises } from './engine/exercises'
import { fromExercise, readAnswer, type Graph } from './engine/graph'
import { initialRules, traverse, type Rules } from './engine/traverse'
import { evaluate, type Task } from './engine/questions'
import { Diagram } from './Diagram'
import Editor from './Editor'
import './styles.css'

const examples = exercises.map(fromExercise)
const sample = 'A B D C E F'

export default function App() {
  const [ur, setUr] = useState(false)
  const t = (a: string, b: string) => (ur ? b : a)
  useEffect(() => {
    document.documentElement.lang = ur ? 'ur-Latn' : 'en'
  }, [ur])
  const [editing, setEditing] = useState(false)
  const [custom, setCustom] = useState<Graph>()
  const [index, setIndex] = useState(0)
  const [view, setView] = useState<
    'solve' | 'import' | 'compare' | 'practice' | 'exam' | 'plan' | 'generator'
  >('solve')
  const [challenge, setChallenge] = useState<Challenge>()
  const [generated, setGenerated] = useState<Graph>()
  const progress = useProgress()
  function graphAt(i: number) {
    if (i === -2) return generated!
    if (i < 0) return custom!
    return examples[i]
  }
  const g = graphAt(index)
  const [rules, setRules] = useState<Rules>({ ...initialRules, target: 'F' })
  const [task, setTask] = useState<Task>('visit')
  const [step, setStep] = useState(1)
  const [moves, setMoves] = useState<string[]>([])
  const [input, setInput] = useState(sample)
  const [blank, setBlank] = useState(false)
  const [graded, setGraded] = useState(false)
  const [blind, setBlind] = useState(false)
  const [hint, setHint] = useState(false)
  const bfs = rules.algorithm === 'BFS'
  const visit = task === 'visit'
  const trace = traverse(g, rules, moves)
  const { visits, frames, failure } = trace
  const { choices, frontier } = frames.at(-1)!
  const complete = !choices.length
  const hidden = blind && !hint && !complete
  const question = evaluate(
    g,
    rules,
    { task, vertex: rules.target, step },
    input,
  )
  const targetTask = ['distance', 'path', 'parent'].includes(task)
  const options = g.labels.map((n) => <option key={n}>{n}</option>)
  function attempt(next: string[], score = false) {
    if (score) {
      const review = traverse(g, rules, next)
      if (review.failure || !review.frames.at(-1)!.choices.length)
        progress.record(
          rules.algorithm,
          review.failure?.reason,
          challenge?.topic,
        )
    }
    setMoves(next)
    setHint(false)
    setBlank(false)
    setGraded(false)
  }
  function clear() {
    progress.reset()
    attempt([])
    setInput('')
  }
  function configure(change: Partial<Rules>, next: Task = task) {
    setChallenge(undefined)
    const updated = { ...rules, ...change }
    if (next !== 'visit') updated.scope = 'reachable'
    if (
      ['parent', 'frontier', 'finish'].includes(next) &&
      updated.order === 'any'
    )
      updated.order = 'asc'
    setRules(updated)
    setTask(next)
    setStep(1)
    clear()
  }
  function load(i: number, graph: Graph) {
    const start = i < 0 ? graph.labels[0] : exercises[i].start
    setIndex(i)
    configure({ start, target: graph.labels.at(-1)! })
    if (
      !i &&
      bfs &&
      visit &&
      rules.scope === 'reachable' &&
      rules.order === 'asc'
    )
      setInput(sample)
  }
  function begin(c: Challenge) {
    const created = generate(c)
    setIndex(-2)
    setGenerated(created.graph)
    configure(created.rules, 'visit')
    setChallenge(c)
    setView('solve')
    setEditing(false)
    setBlind(true)
  }
  function importDraft(d: Draft) {
    setIndex(-1)
    setCustom(d.graph)
    configure(d.rules, d.task)
    setStep(d.step)
    setEditing(false)
    setView('solve')
  }
  function pick(n: string) {
    const next = visit ? [...visits, n] : [...readAnswer(input, g), n]
    setInput(next.join(' '))
    if (visit) attempt(next, true)
    else {
      setGraded(false)
      setBlank(false)
    }
  }
  const n = failure?.node
  const first = choices[0]
  const variants = choices.join(', ')
  const orderName = {
    asc: t('Ascending', 'Chhoti se bari'),
    desc: t('Descending', 'Bari se chhoti'),
    listed: t('As entered', 'Di hui tarteeb'),
    any: t('Any valid order', 'Koi bhi sahi tarteeb'),
  }
  const taskNames: Record<Task, string> = {
    visit: t('Visit order', 'Visit ki tarteeb'),
    path: t('Shortest path', 'Sab se chhota raasta'),
    distance: t('Distance', 'Faasla (edges)'),
    level: t('Nodes at level', 'Level ki nodes'),
    parent: t('Tree parent', 'Parent node'),
    finish: t('Finish order', 'Mukammal honay ki tarteeb'),
    frontier: bfs
      ? t('Queue after step', 'Step ke baad queue')
      : t('Stack after step', 'Step ke baad stack'),
  }
  const tasks: Task[] = bfs
    ? ['visit', 'path', 'distance', 'level', 'frontier', 'parent']
    : ['visit', 'finish', 'frontier', 'parent']
  const container = bfs ? t('Queue', 'Queue') : t('Stack', 'Stack')
  let heading = t('Choose your first node', 'Pehli node chunein')
  let message = t(
    'Start at ' + rules.start + ' or submit the visit order.',
    rules.start + ' se shuru karein ya poora jawab dein.',
  )
  if (visits.length) {
    heading = t('Correct so far', 'Ab tak sahi hai')
    message = bfs
      ? t(
          'Take the oldest waiting node first.',
          'Sab se pehle aane wali node chunein.',
        )
      : t(
          'Explore the deepest active node with an unvisited neighbour.',
          'Stack mein sab se upar wali node ka unvisited neighbour chunein.',
        )
  }
  if (complete) {
    heading = t('Traversal complete', 'Traversal mukammal')
    message = t(
      'You visited ' + visits.length + ' nodes.',
      visits.length + ' nodes visit ho gayi hain.',
    )
    if (visits.length < g.labels.length)
      message = t(
        'The remaining nodes have no path from your start.',
        'Baqi nodes tak koi raasta nahi.',
      )
    if (rules.scope === 'target')
      message = visits.includes(rules.target)
        ? t('Target reached. Stop here.', 'Target mil gaya. Yahin ruk jaayein.')
        : t(
            'Target unreachable from this start.',
            'Yahan se target tak raasta nahi.',
          )
  }
  if (failure) {
    heading = t('Check step ', 'Step dobara dekhein · ') + (visits.length + 1)
    const why = {
      unknown: t(
        'No vertex named ' + n + '.',
        'Is graph mein ' + n + ' nahi hai.',
      ),
      extra: t(
        'Stop at step ' + visits.length + '. The traversal has ended.',
        'Step ' + visits.length + ' par ruk jaayein.',
      ),
      repeat: t(n + ' was already visited.', n + ' pehle visit ho chuki hai.'),
      early:
        rules.order === 'any'
          ? t(
              'An earlier group is still waiting.',
              'Pehle wali nodes abhi queue mein hain.',
            )
          : t(
              n + ' joined the queue after ' + first + '.',
              n + ' queue mein ' + first + ' ke baad aayi thi.',
            ),
      unseen: t(
        n + ' has not entered the queue yet.',
        n + ' abhi queue mein nahi aayi.',
      ),
      depth: frontier.length
        ? t(
            'Continue from ' + frontier.at(-1) + ' before backtracking.',
            'Wapas jaane se pehle ' + frontier.at(-1) + ' se aage barhein.',
          )
        : t('Begin at the selected root.', 'Chuni hui root se shuru karein.'),
      order: t(
        'Use the selected neighbour order.',
        'Chuni hui tarteeb istemal karein.',
      ),
    }
    message = why[failure.reason]
    if (!hidden && first)
      message += t(' Next options — ', ' Agli nodes — ') + variants + '.'
  }
  if (hint && !complete) {
    heading = t('Next valid moves', 'Agli sahi chaal')
    message = t('Select ', 'Chunein ') + variants + '.'
  }
  const prompts: Record<Task, string> = {
    visit: bfs
      ? t(
          'Visit the front of the queue. Add each new neighbour once.',
          'Queue ki pehli node chunein. Har naya neighbour sirf aik baar daalein.',
        )
      : t(
          'Use recursive DFS preorder. Go deeper before backtracking.',
          'Recursive DFS mein pehle gehra jaayein, phir wapas aayein.',
        ),
    path: t(
      'Enter any shortest path, including the start and target.',
      'Sab se chhota raasta start aur target ke saath likhein.',
    ),
    distance: t(
      'Count edges on a shortest path from the start to the target.',
      'Start se target tak chhotay tareen raastay ke edges ginein.',
    ),
    level: t(
      'List every vertex at this distance, in any order. The start is level 0.',
      'Is faaslay ki saari nodes likhein. Shuru ka level 0 hai.',
    ),
    parent: t(
      'Which vertex first discovers the target in the traversal tree?',
      'Target ko pehli baar kis node se discover kiya?',
    ),
    finish: t(
      'List nodes in the order their recursive DFS calls return.',
      'Nodes ki tarteeb likhein jab DFS calls wapas aati hain.',
    ),
    frontier: bfs
      ? t(
          'Write the queue from front to back after this many visits.',
          'Itne visits ke baad queue aagay se peechay likhein.',
        )
      : t(
          'Write the call stack from bottom to top after backtracking, just before the next visit.',
          'Wapas aane ke baad agli visit se pehle stack neechay se upar likhein.',
        ),
  }
  const state = (node: string): [string, string] => {
    const chosen = visits.includes(node)
    const marked = !hidden && frontier.includes(node)
    const kind =
      marked && (!bfs || !chosen) ? 'queued' : chosen ? 'visited' : 'unseen'
    return [
      kind + (n === node && !hint ? ' wrong' : ''),
      kind === 'queued'
        ? bfs
          ? 'Queued'
          : 'Active'
        : chosen
          ? 'Visited'
          : 'Unseen',
    ]
  }
  function chips(items: string[]) {
    return (
      <div className="chips">
        {items.length ? (
          items.map((v) => <span key={v}>{v}</span>)
        ) : (
          <small>{t('Empty', 'Khaali')}</small>
        )}
      </div>
    )
  }
  return (
    <>
      <header>
        <div className="wrap nav">
          <div className="brand">
            <img src="/mark.svg" width="36" height="36" alt="" />
            TraceLab
          </div>
          <button onClick={() => setUr(!ur)}>
            {ur ? 'English' : 'Roman Urdu'}
          </button>
        </div>
      </header>
      <main className="wrap">
        <nav className="tabs" aria-label="Workspace">
          {(
            [
              'solve',
              'import',
              'compare',
              'practice',
              'exam',
              'plan',
              'generator',
            ] as const
          ).map((item, i) => (
            <button
              type="button"
              key={item}
              aria-pressed={view === item}
              onClick={() => {
                setEditing(false)
                if (item === 'compare') progress.assisted()
                setView(item)
              }}
            >
              {
                (ur
                  ? [
                      'Hal karein',
                      'Sawaal daalein',
                      'Muqabla',
                      'Practice',
                      'Imtihaan',
                      'Study plan',
                      'Question generator',
                    ]
                  : [
                      'Solve',
                      'Import question',
                      'Compare BFS & DFS',
                      'Practice lab',
                      'Exam studio',
                      'Study plan',
                      'Question generator',
                    ])[i]
              }
            </button>
          ))}
        </nav>
        <Generator visible={view === 'generator'} />
        {view === 'exam' && (
          <div className="paper-entry">
            <span>Practise sorting, weighted graphs and more.</span>
            <button type="button" onClick={() => setView('generator')}>
              Build a mixed paper →
            </button>
          </div>
        )}
        <Studio
          graph={g}
          rules={rules}
          ur={ur}
          active={view === 'exam'}
          plan={view === 'plan'}
          navigate={setView}
          onBegin={() => progress.assisted()}
        />
        {view === 'import' && (
          <ImportQuestion
            ur={ur}
            close={() => setView('solve')}
            apply={importDraft}
          />
        )}
        {view === 'compare' && (
          <Comparison
            graph={g}
            rules={rules}
            positions={exercises[index]?.positions}
            ur={ur}
            close={() => setView('solve')}
          />
        )}
        {view === 'practice' && (
          <Practice
            ur={ur}
            algorithm={rules.algorithm}
            start={begin}
            progress={progress}
          />
        )}
        {view === 'solve' && (
          <>
            <div className="row hero">
              <div>
                <p className="eyebrow">
                  {t('Graph practice', 'Graph ki practice')} / {rules.algorithm}
                </p>
                <h1>
                  {visit
                    ? t('Which node comes next?', 'Ab kaunsi node aayegi?')
                    : taskNames[task]}
                </h1>
              </div>
              {!editing && (
                <button
                  className="primary create"
                  onClick={() => setEditing(true)}
                >
                  {custom
                    ? t('Edit my graph', 'Graph badlein')
                    : t('+ My own graph', '+ Apna graph')}
                </button>
              )}
            </div>
            {editing ? (
              <Editor
                ur={ur}
                current={custom}
                cancel={() => setEditing(false)}
                apply={(graph) => {
                  setCustom(graph)
                  load(-1, graph)
                  setEditing(false)
                }}
              />
            ) : (
              <>
                {challenge && (
                  <div className="contrast">
                    <span>
                      <b>{challenge.topic}</b> · {challenge.level} ·{' '}
                      <code>{code(challenge)}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => begin({ ...challenge, seed: freshSeed() })}
                    >
                      {t('New variation', 'Nayi misaal')}
                    </button>
                  </div>
                )}
                <div className="settings">
                  <label>
                    {t('Algorithm', 'Algorithm')}
                    <select
                      value={rules.algorithm}
                      onChange={(e) =>
                        configure(
                          { algorithm: e.target.value as Rules['algorithm'] },
                          'visit',
                        )
                      }
                    >
                      <option>BFS</option>
                      <option>DFS</option>
                    </select>
                  </label>
                  <label>
                    {t('Question', 'Sawaal')}
                    <select
                      value={task}
                      onChange={(e) => configure({}, e.target.value as Task)}
                    >
                      {tasks.map((k) => (
                        <option key={k} value={k}>
                          {taskNames[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!['distance', 'level', 'path'].includes(task) && (
                    <label>
                      {t('Neighbour order', 'Neighbours ki tarteeb')}
                      <select
                        value={rules.order}
                        onChange={(e) =>
                          configure({ order: e.target.value as Rules['order'] })
                        }
                      >
                        {Object.entries(orderName)
                          .filter(([k]) => visit || k !== 'any')
                          .map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {visit && (
                    <label>
                      {t('Stop rule', 'Kab rukna hai')}
                      <select
                        value={rules.scope}
                        onChange={(e) =>
                          configure({ scope: e.target.value as Rules['scope'] })
                        }
                      >
                        <option value="reachable">
                          {t('Reachable nodes', 'Sirf reachable nodes')}
                        </option>
                        <option value="all">
                          {t('All components', 'Saare hissay')}
                        </option>
                        <option value="target">
                          {t('At target', 'Target par')}
                        </option>
                      </select>
                    </label>
                  )}
                  {(rules.scope === 'target' || targetTask) && (
                    <label>
                      {t('Target', 'Target')}
                      <select
                        value={rules.target}
                        onChange={(e) => configure({ target: e.target.value })}
                      >
                        {options}
                      </select>
                    </label>
                  )}
                  {['level', 'frontier'].includes(task) && (
                    <label>
                      {task === 'level'
                        ? t('Level', 'Level')
                        : t('After step', 'Step ke baad')}
                      <select
                        value={step}
                        onChange={(e) => {
                          setStep(+e.target.value)
                          clear()
                        }}
                      >
                        {Array.from({ length: question.length + 1 }, (_, i) => (
                          <option key={i}>{i}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <p className="intro">
                  {prompts[task]}{' '}
                  {visit &&
                    rules.order === 'any' &&
                    t(
                      'Ties are flexible. The display shows one possible ordering.',
                      'Barabar choices mein koi bhi sahi hai. Aik mumkin tarteeb dikhayi hai.',
                    )}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const nodes = readAnswer(input, g)
                    if (!nodes.length) {
                      setBlank(true)
                      setGraded(false)
                    } else if (visit) attempt(nodes, true)
                    else setGraded(true)
                  }}
                >
                  <label htmlFor="answer">
                    {visit
                      ? t('Check a full attempt', 'Poora jawab check karein')
                      : t('Your answer', 'Aap ka jawab')}
                    <small>
                      {visit
                        ? t(
                            'Separate nodes with spaces or commas.',
                            'Nodes ke darmiyan space ya comma lagayein.',
                          )
                        : t(
                            'Use a dash (-) for empty, none or unreachable.',
                            'Khaali ya na-mumkin ho to dash (-) likhein.',
                          )}
                    </small>
                  </label>
                  <input
                    id="answer"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value)
                      setHint(false)
                      setBlank(false)
                      setGraded(false)
                    }}
                    autoComplete="off"
                    placeholder={
                      visit
                        ? t('Your visit order', 'Apna jawab')
                        : taskNames[task]
                    }
                  />
                  <button type="submit" className="primary">
                    {visit
                      ? t('Check my trace', 'Check karein')
                      : t('Check answer', 'Jawab check karein')}
                  </button>
                  {blank && (
                    <span role="alert">
                      {t(
                        'Enter at least one node.',
                        'Kam az kam aik node likhein.',
                      )}
                    </span>
                  )}
                </form>
                <div className="panels">
                  <section aria-label="Graph">
                    <div className="row controls">
                      <select
                        aria-label={t('Exercise', 'Misaal')}
                        value={index}
                        onChange={(e) => {
                          const i = +e.target.value
                          load(i, graphAt(i))
                        }}
                      >
                        {generated && (
                          <option value="-2">Practice graph</option>
                        )}
                        {custom && (
                          <option value="-1">
                            {t('My own graph', 'Mera graph')}
                          </option>
                        )}
                        {exercises.map((g, i) => (
                          <option key={i} value={i}>
                            0{i + 1} · {t(g.name, g.ur)}
                          </option>
                        ))}
                      </select>
                      <label>
                        {t('Start', 'Shuru')}
                        <select
                          aria-label={t('Start', 'Shuru')}
                          value={rules.start}
                          onChange={(e) => configure({ start: e.target.value })}
                        >
                          {options}
                        </select>
                      </label>
                    </div>
                    <Diagram
                      graph={g}
                      positions={exercises[index]?.positions}
                      pick={pick}
                      state={state}
                      disabled={visit ? complete : task === 'distance'}
                    />
                    <div className="legend">
                      <span>
                        {g.directed
                          ? t('Directed', 'Aik taraf')
                          : t('Undirected', 'Dono taraf')}
                      </span>
                      {visit && (
                        <>
                          <span>
                            <i className="visited" />
                            {t('Visited', 'Visit ho gayi')}
                          </span>
                          {!hidden && (
                            <span>
                              <i className="queued" />
                              {bfs
                                ? t('Queued', 'Queue mein')
                                : t('Active', 'Stack mein')}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                  <section className="trace">
                    {visit ? (
                      <>
                        <div className="row">
                          <h2>{t('Your trace', 'Aap ka jawab')}</h2>
                          <label>
                            <input
                              type="checkbox"
                              checked={blind}
                              onChange={() => {
                                setBlind(!blind)
                                setHint(false)
                              }}
                            />
                            {t('Hide ', 'Chupayein ') + container.toLowerCase()}
                          </label>
                        </div>
                        <div className="queue">
                          <small>
                            {container} ·{' '}
                            {bfs ? 'front → back' : 'bottom → top'}
                          </small>
                          {hidden ? (
                            <p>
                              {t('Hidden during practice', 'Chhupi hui hai')}
                            </p>
                          ) : (
                            chips(frontier)
                          )}
                        </div>
                        <div>
                          <small>{taskNames.visit}</small>
                          {chips(visits)}
                        </div>
                        <div
                          role="status"
                          className={
                            'notice ' + (failure && !hint ? 'error' : '')
                          }
                        >
                          <strong>{heading}</strong>
                          <p>{message}</p>
                          {failure && failure.reason !== 'unknown' && (
                            <>
                              <p>
                                {
                                  coaching[
                                    focusFor(failure.reason, rules.algorithm)
                                  ][ur ? 1 : 0]
                                }
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  begin({
                                    level: challenge?.level ?? 'Easy',
                                    topic: focusFor(
                                      failure.reason,
                                      rules.algorithm,
                                    ),
                                    algorithm: rules.algorithm,
                                    seed: freshSeed(),
                                  })
                                }
                              >
                                {t(
                                  'Practise this mistake',
                                  'Is ghalti ki practice',
                                )}
                              </button>
                            </>
                          )}
                        </div>
                        <div className="actions">
                          {!complete ? (
                            <button
                              className="primary"
                              onClick={() => {
                                progress.assisted()
                                setHint(true)
                              }}
                            >
                              {t('Hint', 'Ishara')}
                            </button>
                          ) : (
                            <button
                              className="primary"
                              onClick={() => {
                                const i = (index + 1) % examples.length
                                load(i, examples[i])
                              }}
                            >
                              {t('Next graph', 'Agla graph')}
                            </button>
                          )}
                          <button
                            disabled={!moves.length}
                            onClick={() => {
                              const next = failure
                                ? visits
                                : visits.slice(0, -1)
                              attempt(next)
                              setInput(next.join(' '))
                            }}
                          >
                            {t('Undo', 'Wapas')}
                          </button>
                          <button onClick={clear}>
                            {t('Restart', 'Dobara')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <h2>
                          {rules.algorithm} · {taskNames[task]}
                        </h2>
                        <p>
                          {t('Start', 'Shuru')} <strong>{rules.start}</strong>{' '}
                          {targetTask && ' → ' + rules.target}
                        </p>
                        <div
                          role="status"
                          className={
                            'notice ' +
                            (graded && !question.correct ? 'error' : '')
                          }
                        >
                          <strong>
                            {graded
                              ? question.correct
                                ? t('Correct answer', 'Sahi jawab')
                                : t('Try again', 'Dobara koshish karein')
                              : t('Ready to check', 'Jawab dein')}
                          </strong>
                          <p>
                            {graded && question.correct
                              ? t(
                                  'Your answer fits this graph.',
                                  'Aap ka jawab sahi hai.',
                                )
                              : prompts[task]}
                          </p>
                          {hint && (
                            <p>
                              {t('One solution', 'Aik hal')} ·{' '}
                              <strong>{question.expected}</strong>
                            </p>
                          )}
                        </div>
                        <div className="actions">
                          <button onClick={() => setHint(!hint)}>
                            {hint
                              ? t('Hide answer', 'Chupayein')
                              : t('Show answer', 'Jawab dikhayein')}
                          </button>
                          <button onClick={clear}>
                            {t('Restart', 'Dobara')}
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                </div>
                <details>
                  <summary>
                    {t(
                      'Step history and graph edges',
                      'Pichlay steps aur graph ke edges',
                    )}
                  </summary>
                  <p>
                    {g.edges
                      .map(([a, b]) => a + (g.directed ? ' → ' : '–') + b)
                      .join('  ·  ')}
                  </p>
                  <ol>
                    {visits.map((n, i) => (
                      <li key={n}>
                        {n}{' '}
                        {!hidden &&
                          ' → [' + frames[i + 1].frontier.join(', ') + ']'}
                      </li>
                    ))}
                  </ol>
                </details>
                <details
                  className="solution"
                  onToggle={(event) => {
                    if (event.currentTarget.open) progress.assisted()
                  }}
                  key={JSON.stringify([
                    rules,
                    index,
                    task,
                    step,
                    g.edges,
                    g.labels,
                  ])}
                >
                  <summary>
                    {t(
                      'Reveal a worked solution',
                      'Hal ke saare steps dekhein',
                    )}
                  </summary>
                  <Walkthrough
                    graph={g}
                    rules={rules}
                    ur={ur}
                    highlight={task === 'frontier' ? step : undefined}
                  />
                </details>
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
