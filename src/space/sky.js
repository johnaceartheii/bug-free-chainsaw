import * as THREE from 'three';

// Gradient sky dome for planet surfaces with atmospheres.
// Follows the camera; colors come from the planet's biome.
export function createSkyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x2a4a8a) },
      bottomColor: { value: new THREE.Color(0x9ab8d8) },
      exponent: { value: 0.6 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float exponent;
      varying vec3 vDir;
      void main() {
        float h = normalize(vDir).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(max(h, 0.0), exponent)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 15), mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

export function setSkyDomeBiome(dome, atmosphere) {
  dome.material.uniforms.topColor.value.set(atmosphere.skyTop);
  dome.material.uniforms.bottomColor.value.set(atmosphere.skyBottom);
}
