import { Flow, flowEdge, iconNode } from '../../../../flow'
import type { SceneProps, Step } from '../../../../kit'

export const title = 'Request path through the backend'
export const diagram = true

export const steps: Step[] = [
  { title: 'Client request.', text: 'The browser sends GET /orders/42 over HTTPS to a single public entry point.' },
  { title: 'API gateway.', text: 'The gateway terminates TLS, checks the token and applies rate limits, so services behind it never see unauthenticated traffic.' },
  { title: 'Orders service.', text: 'The gateway routes the call to the orders service, which owns order data and nothing else.' },
  { title: 'Cache first.', text: 'The service asks Redis before Postgres. A hit returns in under a millisecond and spares the database.' },
  { title: 'Database on a miss.', text: 'On a cache miss the service reads Postgres, then writes the row into Redis with a TTL for the next caller.' },
  { title: 'Event out.', text: 'Writes publish an event to Kafka. Other services (billing, search) consume it asynchronously, so the request does not wait for them.' },
]

// which nodes / edges glow on each step
const nodesOn = [['client'], ['gw'], ['orders'], ['orders', 'redis'], ['orders', 'pg'], ['orders', 'kafka']]
const edgesOn = [[], ['client-gw'], ['gw-orders'], ['orders-redis'], ['orders-pg'], ['orders-kafka']]

export default function Scene({ step, interactive }: SceneProps) {
  const n = (id: string) => nodesOn[step].includes(id)
  const e = (a: string, b: string) => edgesOn[step].includes(`${a}-${b}`)
  const nodes = [
    iconNode('client', 0, 140, { icon: 'lucide:monitor-smartphone', title: 'Client', lines: ['browser'], active: n('client') }),
    iconNode('gw', 220, 140, { icon: 'lucide:shield-check', title: 'API gateway', lines: ['auth, rate limit'], active: n('gw') }),
    iconNode('orders', 460, 140, { icon: 'lucide:package', title: 'Orders service', active: n('orders') }),
    iconNode('redis', 720, 0, { icon: 'logos:redis', title: 'Redis', lines: ['cache'], active: n('redis') }),
    iconNode('pg', 720, 140, { icon: 'logos:postgresql', title: 'Postgres', lines: ['source of truth'], active: n('pg') }),
    iconNode('kafka', 720, 280, { icon: 'logos:kafka-icon', title: 'Kafka', lines: ['events'], active: n('kafka') }),
  ]
  const edges = [
    flowEdge('client', 'gw', e('client', 'gw')),
    flowEdge('gw', 'orders', e('gw', 'orders')),
    flowEdge('orders', 'redis', e('orders', 'redis')),
    flowEdge('orders', 'pg', e('orders', 'pg')),
    flowEdge('orders', 'kafka', e('orders', 'kafka')),
  ]
  return <Flow nodes={nodes} edges={edges} interactive={interactive} />
}
