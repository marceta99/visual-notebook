import { Glow, Label, Link, Model, Packet, type SceneProps, type Step, type Vec3 } from '../../../../kit'

export const title = 'Uploading a file'
export const camera = [0, 3, 12]

export const steps: Step[] = [
  { title: 'Client.', text: 'The laptop sends the file to the API over HTTPS. Large files go in chunks so a dropped connection only retries one chunk.' },
  { title: 'Server.', text: 'The API server checks the user is allowed to upload and validates size and type before touching storage.' },
  { title: 'Storage.', text: 'The server streams the bytes into object storage. It keeps only metadata (owner, key, size) in its own database.' },
  { title: 'Done.', text: 'Storage confirms the write, and the server answers the client with the file id it can use to fetch the file later.' },
]

const P: Record<string, Vec3> = { laptop: [-4.5, 0, 0], server: [0, 0, 0], store: [4.5, 0, 0] }
const paths: Vec3[][] = [
  [P.laptop, P.server],
  [P.server, P.server],
  [P.server, P.store],
  [P.store, P.server, P.laptop],
]

export default function Scene({ step }: SceneProps) {
  return (
    <>
      <Glow />
      <Model name="laptop" position={[-4.5, -0.8, 0]} scale={4} />
      <Model name="server-rack" position={[0, -0.8, 0]} scale={2} />
      <Model name="chest" position={[4.5, -0.8, 0]} scale={2} />
      <Label text="Client" position={[-4.5, 1.8, 0]} />
      <Label text="API server" position={[0, 1.8, 0]} />
      <Label text="Object storage" position={[4.5, 1.8, 0]} />
      <Link from={P.laptop} to={P.server} active={step === 0 || step === 3} />
      <Link from={P.server} to={P.store} active={step === 2 || step === 3} />
      <Packet path={paths[step]} active={step !== 1} trail={8} sparkle />
    </>
  )
}
