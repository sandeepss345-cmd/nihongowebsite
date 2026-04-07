import { useRef, useEffect } from 'react'
import * as THREE from 'three'

export default function AudioSphere({ active }: { active:boolean }) {
  const ref    = useRef<HTMLDivElement>(null)
  const active$ = useRef(active)
  useEffect(() => { active$.current = active }, [active])

  useEffect(() => {
    const el = ref.current; if (!el) return
    const W = el.clientWidth, H = el.clientHeight
    const scene    = new THREE.Scene()
    const cam      = new THREE.PerspectiveCamera(70, W/H, 0.1, 100)
    cam.position.z = 3
    const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true })
    renderer.setSize(W,H); renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setClearColor(0,0); el.appendChild(renderer.domElement)

    const geo  = new THREE.IcosahedronGeometry(1, 5)
    const mat  = new THREE.MeshPhongMaterial({ color:0xe8829a, emissive:0x5a1030, emissiveIntensity:0.4, shininess:60, transparent:true, opacity:0.88 })
    const mesh = new THREE.Mesh(geo, mat); scene.add(mesh)
    const wireMat = new THREE.MeshBasicMaterial({ color:0xffd700, wireframe:true, transparent:true, opacity:0.12 })
    const wire    = new THREE.Mesh(geo.clone(), wireMat); wire.scale.setScalar(1.02); scene.add(wire)
    const ringGeo = new THREE.TorusGeometry(1.5, 0.015, 8, 100)
    const ring    = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color:0xff6b9d, transparent:true, opacity:0.25 }))
    ring.rotation.x = Math.PI/3; scene.add(ring)
    const ring2   = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.01, 8, 100), new THREE.MeshBasicMaterial({ color:0xffd700, transparent:true, opacity:0.15 }))
    ring2.rotation.x = -Math.PI/4; ring2.rotation.y = Math.PI/6; scene.add(ring2)

    const pulseRings: THREE.Mesh[] = []
    for (let i=0;i<4;i++) {
      const pr = new THREE.Mesh(new THREE.TorusGeometry(1+i*0.3,0.008,8,60), new THREE.MeshBasicMaterial({ color:0xff6b9d, transparent:true, opacity:0 }))
      scene.add(pr); pulseRings.push(pr)
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.4))
    const pl = new THREE.PointLight(0xff6b9d, 2.5, 15); pl.position.set(2,2,2); scene.add(pl)
    const gl = new THREE.PointLight(0xffd700, 1.5, 12); gl.position.set(-2,-1,2); scene.add(gl)

    const origPos = new Float32Array(geo.attributes.position.array)
    let t = 0, id: number

    const tick = () => {
      id = requestAnimationFrame(tick); t += 0.016
      mesh.rotation.y += 0.006; mesh.rotation.x += 0.002
      wire.rotation.y -= 0.004; ring.rotation.z += 0.005; ring2.rotation.z -= 0.003
      mesh.position.y = Math.sin(t*0.9)*0.06

      const pos = geo.attributes.position
      if (active$.current) {
        for (let i=0;i<pos.count;i++) {
          const ox=origPos[i*3], oy=origPos[i*3+1], oz=origPos[i*3+2]
          const n = Math.sin(t*4+ox*6)*Math.cos(t*3+oy*5)*0.1
          pos.setXYZ(i, ox+ox*n, oy+oy*n, oz+oz*n)
        }
        pos.needsUpdate=true
        mesh.scale.setScalar(1+Math.sin(t*7)*0.06)
        mat.emissiveIntensity = 0.5+Math.sin(t*5)*0.25
        pulseRings.forEach((pr,i) => {
          const ph = ((t*0.9+i*0.25)%1)
          pr.scale.setScalar(1+ph*2)
          ;(pr.material as THREE.MeshBasicMaterial).opacity = (1-ph)*0.45
        })
        pl.intensity = 2.5+Math.sin(t*3)*1
      } else {
        for (let i=0;i<pos.count;i++) pos.setXYZ(i,origPos[i*3],origPos[i*3+1],origPos[i*3+2])
        pos.needsUpdate=true
        mesh.scale.lerp(new THREE.Vector3(1,1,1), 0.08)
        mat.emissiveIntensity = 0.35
        pulseRings.forEach(pr => { (pr.material as THREE.MeshBasicMaterial).opacity = 0 })
        pl.intensity = 2
      }
      renderer.render(scene, cam)
    }
    tick()
    return () => { cancelAnimationFrame(id); renderer.dispose(); if(el.contains(renderer.domElement)) el.removeChild(renderer.domElement) }
  }, [])

  return <div ref={ref} style={{ width:'100%', height:'100%' }} />
}
