// Finish each character's face: rosy princess cheeks, softer apple cheeks,
// and navy T. rex eyes with small highlights.
// The mask follows rest-position coordinates, so it stays on the cheeks as
// the head animates. These materials are prepared once and shared by clones.
export function finishModelMaterials(scene, personality) {
  if (!['apple', 'princess', 'dinosaur'].includes(personality)) return;
  const apple = personality === 'apple';
  const correction = personality === 'dinosaur' ? `
    float iris = smoothstep(0.12, 0.3, diffuseColor.b - max(diffuseColor.r, diffuseColor.g))
      * smoothstep(0.61, 0.65, vFacePosition.y);
    float glint = 1.0 - smoothstep(0.006, 0.010, length(vec3(
      vFacePosition.x - 0.236, vFacePosition.y - 0.710, abs(vFacePosition.z) - 0.152)));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.012, 0.018, 0.055), vec3(1.0), glint), iris);
  ` : apple ? `
    vec2 cheek = vec2((vFacePosition.y + 0.14) / 0.13,
      (abs(vFacePosition.z) - 0.27) / 0.13);
    float region = (1.0 - smoothstep(0.8, 1.3, length(cheek)))
      * smoothstep(0.28, 0.34, vFacePosition.x);
    float blush = smoothstep(0.015, 0.065, min(diffuseColor.g, diffuseColor.b))
      * smoothstep(0.4, 0.75, diffuseColor.r);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.018, 0.02), region * blush * 0.82);
  ` : `
    vec2 cheek = vec2((vFacePosition.y - 0.599) / 0.026,
      (abs(vFacePosition.z) - 0.112) / 0.044);
    float region = (1.0 - smoothstep(0.25, 1.15, length(cheek)))
      * smoothstep(0.10, 0.13, vFacePosition.x);
    float skin = smoothstep(0.55, 0.85, diffuseColor.r)
      * (1.0 - smoothstep(0.4, 0.6, diffuseColor.b));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.16, 0.21), region * skin * 0.75);
  `;
  const prepared = new Map();
  scene.traverse(node => {
    if (!node.isMesh) return;
    const prepare = original => {
      if (prepared.has(original)) return prepared.get(original);
      const material = original.clone();
      material.customProgramCacheKey = () => `face-finish-${personality}-v2`;
      material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 vFacePosition;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvFacePosition = position;');
        shader.fragmentShader = 'varying vec3 vFacePosition;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n' + correction);
      };
      prepared.set(original, material);
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(prepare) : prepare(node.material);
  });
}
