import { Link, Node, Packet, type SceneProps, type Step, type Vec3 } from '../../../kit'

export const title = 'Non-clustered index → heap'

export const steps: Step[] = [
  { title: 'Query arrives.', text: 'SELECT * FROM orders WHERE customer_id = 42. There is a non-clustered index on customer_id, so the engine starts at the index root.' },
  { title: 'Root page.', text: 'Keys 30 | 60 split the range in three. 30 ≤ 42 < 60, so follow the middle pointer down to a leaf page.' },
  { title: 'Leaf page.', text: 'The entry for 42 is found. A non-clustered leaf holds only the key and a row locator (RID = page 1, slot 4), not the row itself.' },
  { title: 'RID lookup.', text: 'SELECT * needs columns the index does not have, so the engine jumps to heap page P1. This is one extra random page read per matching row.' },
  { title: 'Read the row.', text: 'Slot 4 of P1 holds the full row, which is returned. Heap rows sit in no particular order. On a clustered table the locator is the clustered key instead, so this hop becomes a second B-tree descent.' },
]

const query: Vec3 = [-7, 3.2, 0]
const root: Vec3 = [-3, 3.2, 0]
const leaves: Vec3[] = [[-6, 0, 0], [-3, 0, 0], [0, 0, 0]]
const heap: Vec3[] = [[5, 3.2, 0], [5, 0.6, 0], [5, -2, 0]]

export default function Scene({ step }: SceneProps) {
  return (
    <>
      <Node position={query} size={[2.8, 0.9, 0.6]} label="Query" lines={['customer_id = 42']} active={step === 0} />

      <Node position={root} label="Index root" lines={['30  |  60']} active={step === 1} />
      {leaves.map((leaf, i) => (
        <Link key={i} from={root} to={leaf} active={i === 1 && step >= 1} />
      ))}
      <Node position={leaves[0]} label="Leaf" lines={['10 → P2:s2', '22 → P3:s3']} />
      <Node
        position={leaves[1]}
        label="Leaf (key → RID)"
        lines={['31 → P3:s2', '42 → P1:s4', '57 → P2:s1']}
        activeLine={step >= 2 ? 1 : undefined}
        active={step === 2}
      />
      <Node position={leaves[2]} label="Leaf" lines={['60 → P1:s2', '88 → P1:s1']} />

      <Link from={leaves[1]} to={heap[0]} active={step >= 3} />
      <Node
        position={heap[0]}
        size={[3, 1.2, 0.6]}
        label="Heap page P1"
        lines={['s1 · customer 88', 's2 · customer 60', 's4 · customer 42']}
        activeLine={step === 4 ? 2 : undefined}
        active={step >= 3}
      />
      <Node position={heap[1]} size={[3, 1.2, 0.6]} label="Heap page P2" lines={['s1 · customer 57', 's2 · customer 10']} />
      <Node position={heap[2]} size={[3, 1.2, 0.6]} label="Heap page P3" lines={['s2 · customer 31', 's3 · customer 22']} />

      <Packet path={[query, root]} active={step === 0} />
      <Packet path={[root, leaves[1]]} active={step === 1} />
      <Packet path={[leaves[1], heap[0]]} active={step === 3} />
      <Packet path={[heap[0], [5, 5, 0], [-7, 5, 0], query]} active={step === 4} seconds={2.5} color="#06d6a0" />
    </>
  )
}
