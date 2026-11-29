import { IconSprite } from '../../../../icons'
import { Link, Node, Packet, type SceneProps, type Step, type Vec3 } from '../../../../kit'

export const title = 'A read through a cache'

export const steps: Step[] = [
  { title: 'Client.', text: 'A user opens a page. The browser sends a read request toward the backend.' },
  { title: 'Server.', text: 'The app server receives it. It first looks in the cache, because memory is far faster than disk.' },
  { title: 'Cache miss.', text: 'Redis does not have the key yet, so the server falls through to the database.' },
  { title: 'Database read.', text: 'Postgres reads the row from disk or its buffer cache and returns it. This is the slow path.' },
  { title: 'Fill the cache.', text: 'The server stores the result in Redis. The next identical request will stop at the cache.' },
]

const P: Record<string, Vec3> = { client: [-5, 0, 0], server: [-1.5, 0, 0], redis: [2, 2, 0], pg: [2, -2, 0] }
const paths: Vec3[][] = [
  [P.client, P.server],
  [P.server, P.server],
  [P.server, P.redis],
  [P.server, P.pg],
  [P.server, P.redis],
]
const on = [['client'], ['server'], ['server', 'redis'], ['server', 'pg'], ['server', 'redis']]

export default function Scene({ step }: SceneProps) {
  const a = (k: string) => on[step].includes(k)
  return (
    <>
      <Link from={P.client} to={P.server} active={step === 0} />
      <Link from={P.server} to={P.redis} active={step === 2 || step === 4} />
      <Link from={P.server} to={P.pg} active={step === 3} />
      <Node position={P.client} size={[2, 1.4, 0.6]} label="Client" active={a('client')} />
      <Node position={P.server} size={[2, 1.4, 0.6]} label="App server" active={a('server')} />
      <Node position={P.redis} size={[2, 1.4, 0.6]} label="Redis" active={a('redis')} />
      <Node position={P.pg} size={[2, 1.4, 0.6]} label="Postgres" shape="cylinder" active={a('pg')} />
      <IconSprite name="lucide:monitor-smartphone" position={[-5, 0, 0.5]} size={0.8} />
      <IconSprite name="lucide:server" position={[-1.5, 0, 0.5]} size={0.8} />
      <IconSprite name="logos:redis" position={[2, 2, 0.5]} size={0.8} />
      <IconSprite name="logos:postgresql" position={[2, -2, 0.5]} size={0.8} />
      <Packet path={paths[step]} active={step !== 1} />
    </>
  )
}
