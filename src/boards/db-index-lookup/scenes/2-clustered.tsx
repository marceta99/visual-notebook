import { Link, Node, Packet, type SceneProps, type Step, type Vec3 } from '../../../kit'

export const title = 'Clustered index'

export const steps: Step[] = [
  { title: 'Query arrives.', text: 'SELECT * FROM orders WHERE id = 42. The table is clustered on id, so the table itself is this B-tree.' },
  { title: 'Root page.', text: 'Same descent as any B-tree: 30 ≤ 42 < 60, follow the middle pointer.' },
  { title: 'Leaf page = data page.', text: 'The leaf level holds the full rows, physically sorted by id. The row for 42 is right here. There is no heap and no second hop.' },
  { title: 'Return the row.', text: 'One descent, done. That is why a table can have only one clustered index: the rows can be stored in only one order.' },
  { title: 'Range scan.', text: 'WHERE id BETWEEN 42 AND 70: leaf pages are linked in key order, so the engine walks sideways and reads neighbouring rows sequentially.' },
]

const query: Vec3 = [-6.5, 3.2, 0]
const root: Vec3 = [0, 3.2, 0]
const leaves: Vec3[] = [[-4.2, 0, 0], [0, 0, 0], [4.2, 0, 0]]
const leafSize: Vec3 = [3.4, 1.2, 0.6]

export default function Scene({ step }: SceneProps) {
  return (
    <>
      <Node position={query} size={[2, 0.9, 0.6]} label="Query" lines={['id = 42']} active={step === 0} />

      <Node position={root} label="Clustered index root" lines={['30  |  60']} active={step === 1} />
      {leaves.map((leaf, i) => (
        <Link key={i} from={root} to={leaf} active={i === 1 && step >= 1} />
      ))}
      <Link from={leaves[0]} to={leaves[1]} />
      <Link from={leaves[1]} to={leaves[2]} active={step === 4} />

      <Node position={leaves[0]} size={leafSize} label="Leaf = rows" lines={['10 · Ana · Paris', '22 · Bo · Rome']} />
      <Node
        position={leaves[1]}
        size={leafSize}
        label="Leaf = rows"
        lines={['31 · Cy · Oslo', '42 · Dee · Bern', '57 · Eli · Riga']}
        activeLine={step >= 2 ? 1 : undefined}
        active={step >= 2}
      />
      <Node
        position={leaves[2]}
        size={leafSize}
        label="Leaf = rows"
        lines={['60 · Flo · Kyiv', '88 · Gus · Lima']}
        activeLine={step === 4 ? 0 : undefined}
        active={step === 4}
      />

      <Packet path={[query, root]} active={step === 0} />
      <Packet path={[root, leaves[1]]} active={step === 1} />
      <Packet path={[leaves[1], [0, -1.6, 0], [-6.5, -1.6, 0], query]} active={step === 3} seconds={2.5} color="#06d6a0" />
      <Packet path={[leaves[1], leaves[2]]} active={step === 4} />
    </>
  )
}
