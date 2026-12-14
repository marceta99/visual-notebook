import { Diagram } from '../../../../diagram'
import { col, Flow, H, Hover, Legend, Node, Title, W, Zone } from '../../../../hoverMap'

// Static map: every card says what the part does, hovering it shows an example of its output.
export const title = 'Image upload · hover a card for an example'
export const diagram = true

const Y = 160
const mid = Y + H / 2
const right = (i: number) => col(i) + W

export default function Scene() {
  return (
    <Diagram width={1240} height={460}>
      {/* Hover gets the same size as Diagram, so an expanded card stays inside the drawing. */}
      <Hover width={1240} height={460}>
        <Title sub="Hover a card to see an example of what it produces (values are illustrative).">Image upload</Title>
        <Legend kinds={['user', 'infra', 'data']} x={780} y={40} labels={{ infra: 'Backend', data: 'Storage' }} />

        <Zone x={col(1) - 20} y={110} w={2 * 300 + W + 40} h={230} kind="infra" title="Backend" sub="after the request arrives" />

        <Flow points={[[right(0), mid], [col(1) - 4, mid]]} />
        <Flow points={[[right(1), mid], [col(2) - 4, mid]]} />
        <Flow points={[[right(2), mid], [col(3) - 4, mid]]} />

        <Node x={col(0)} y={Y} kind="user" title="Browser" tech="multipart/form-data" desc="Sends the picked photo to the server." m="1"
          ex={{ out: ['POST /photos', 'Content-Type: multipart/form-data', 'file: cat.jpg  (3.1 MB)'], what: 'The raw file travels in the request body, together with its name and type.' }} />
        <Node x={col(1)} y={Y} kind="infra" title="Validate" tech="type + size check" desc="Rejects files that are too big or are not images." m="2"
          ex={{ out: ['{ "ok": true,', '  "type": "image/jpeg",', '  "bytes": 3251044 }'], what: 'The type is read from the file content, because a file name can lie.' }} />
        <Node x={col(2)} y={Y} kind="infra" title="Resize" tech="sharp" desc="Makes smaller copies, so pages load fast." m="3"
          ex={{ out: ['cat-200.webp    9 KB', 'cat-800.webp   74 KB', 'cat-1600.webp 210 KB'], what: 'One file per display size; the browser downloads only the one it needs.' }} />
        <Node x={col(3)} y={Y} kind="data" title="Object storage" tech="S3" desc="Keeps the files and serves them by URL." m="4"
          ex={{ out: ['s3://photos/42/cat-800.webp'], what: 'The database stores only this key, never the image itself.' }} />
      </Hover>
    </Diagram>
  )
}
