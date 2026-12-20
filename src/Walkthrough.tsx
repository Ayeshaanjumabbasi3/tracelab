import type { Graph } from './engine/graph'
import { traverse, type Rules } from './engine/traverse'

type Props = { graph: Graph; rules: Rules; ur: boolean; highlight?: number }
export default function Walkthrough({ graph, rules, ur, highlight }: Props) {
  const t = (a: string, b: string) => (ur ? b : a)
  const solution = traverse(graph, rules, [], true)
  const dfs = rules.algorithm === 'DFS'
  const join = (v: string[]) => (v.length ? v.join(' ') : '–')
  return (
    <div className="walk">
      <p>
        {t('One valid traversal', 'Aik sahi tarteeb')} ·{' '}
        {solution.visits.join(' → ')}
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{t('Visit', 'Node')}</th>
              <th>{t('Parent', 'Parent')}</th>
              <th>{dfs ? t('Depth', 'Gehrai') : t('Level', 'Level')}</th>
              <th>{dfs ? 'Stack ↑' : 'Queue →'}</th>
              {dfs && <th>{t('Returned this step', 'Is step par wapas')}</th>}
            </tr>
          </thead>
          <tbody>
            {solution.frames.map((frame, i) => {
              const current = solution.visits[i - 1]
              const before = solution.frames[i - 1]
              return (
                <tr key={i} className={highlight === i ? 'focus' : ''}>
                  <td>{i}</td>
                  <td>{current ?? '–'}</td>
                  <td>{solution.parents.get(current) ?? '–'}</td>
                  <td>{solution.depths.get(current) ?? '–'}</td>
                  <td>{join(frame.frontier)}</td>
                  {dfs && (
                    <td>
                      {join(frame.finished.slice(before?.finished.length ?? 0))}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
