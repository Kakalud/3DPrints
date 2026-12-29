// Zapis modelu do pliku: STL (sama bryła) i 3MF (bryła + ustawienia druku dla Bambu Studio).
const ModelFile = (function () {
  // Zbiera trójkąty ze wszystkich siatek grupy three.js: [[x,y,z],[x,y,z],[x,y,z]]
  function fromGroup(group) {
    const triangles = [];
    group.updateMatrixWorld(true);
    group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const pos = mesh.geometry.attributes.position;
      const index = mesh.geometry.index;
      const point = (i) => new THREE.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld).toArray();
      const count = index ? index.count : pos.count;
      for (let i = 0; i < count; i += 3) triangles.push([point(i), point(i + 1), point(i + 2)]);
    });
    return triangles;
  }

  function download(data, name, type) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type }));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  function stl(triangles) {
    const view = new DataView(new ArrayBuffer(84 + triangles.length * 50));
    view.setUint32(80, triangles.length, true);
    let at = 84;
    for (const t of triangles) {
      const [a, b, c] = t;
      const u = [0, 1, 2].map((k) => b[k] - a[k]);
      const v = [0, 1, 2].map((k) => c[k] - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n) || 1;
      for (const x of [...n.map((k) => k / len), ...a, ...b, ...c]) { view.setFloat32(at, x, true); at += 4; }
      at += 2;
    }
    return view.buffer;
  }

  // Najprostszy ZIP bez kompresji; plik 3MF jest archiwum ZIP
  function zip(files) {
    const table = Array.from({ length: 256 }, (_, n) => {
      for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
      return n >>> 0;
    });
    const crc = (d) => { let c = ~0; for (const b of d) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const enc = new TextEncoder();
    const body = [], central = [];
    let offset = 0, centralSize = 0;
    for (const [name, text] of Object.entries(files)) {
      const n = enc.encode(name), d = enc.encode(text), sum = crc(d);
      const head = (signature, extra) => {
        const v = new DataView(new ArrayBuffer(extra ? 46 : 30));
        const s = extra ? 2 : 0;
        v.setUint32(0, signature, true);
        if (extra) v.setUint16(4, 20, true);
        v.setUint16(4 + s, 20, true);
        v.setUint16(6 + s, 0x0800, true);
        v.setUint16(12 + s, 0x5c21, true); // stała data, 1 stycznia 2026
        v.setUint32(14 + s, sum, true);
        v.setUint32(18 + s, d.length, true);
        v.setUint32(22 + s, d.length, true);
        v.setUint16(26 + s, n.length, true);
        if (extra) v.setUint32(42, offset, true);
        return new Uint8Array(v.buffer);
      };
      const local = head(0x04034b50, false), entry = head(0x02014b50, true);
      body.push(local, n, d);
      central.push(entry, n);
      offset += local.length + n.length + d.length;
      centralSize += entry.length + n.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    const count = Object.keys(files).length;
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, count, true);
    end.setUint16(10, count, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...body, ...central, end.buffer]);
  }

  // print: { walls, infill } – patrz window.PRINT w plikach generatorów
  function project3mf(triangles, name, print, base) {
    const ids = new Map(), vertices = [], faces = [];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const t of triangles) {
      const f = t.map((p) => {
        const key = p.map((x) => x.toFixed(4)).join(' ');
        if (!ids.has(key)) {
          ids.set(key, vertices.length);
          vertices.push(key.split(' '));
          p.forEach((x, k) => { min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x); });
        }
        return ids.get(key);
      });
      if (new Set(f).size === 3) faces.push(f);
    }
    const settings = {
      wall_loops: String(print.walls),
      sparse_infill_density: print.infill + '%',
      sparse_infill_pattern: 'gyroid',
      layer_height: '0.2',
      enable_support: '0'
    };
    const project = Object.assign({}, base, settings, {
      different_settings_to_system: [Object.keys(settings).sort().join(';'), '', '']
    });
    const meta = Object.entries(settings).filter(([k]) => k !== 'layer_height')
      .map(([k, v]) => `    <metadata key="${k}" value="${v}"/>`).join('\n');
    const move = [128 - (min[0] + max[0]) / 2, 128 - (min[1] + max[1]) / 2, -min[2]].map((x) => x.toFixed(4)).join(' ');
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    return zip({
      '[Content_Types].xml': xml + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
      '_rels/.rels': xml + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      '3D/3dmodel.model': xml + `<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">
 <metadata name="Application">BambuStudio-${base.version}</metadata>
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <resources>
  <object id="1" type="model"><mesh><vertices>
${vertices.map((v) => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join('\n')}
</vertices><triangles>
${faces.map((f) => `<triangle v1="${f[0]}" v2="${f[1]}" v3="${f[2]}"/>`).join('\n')}
</triangles></mesh></object>
  <object id="2" type="model"><components><component objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></components></object>
 </resources>
 <build><item objectid="2" transform="1 0 0 0 1 0 0 0 1 ${move}" printable="1"/></build>
</model>`,
      'Metadata/project_settings.config': JSON.stringify(project, null, 1),
      'Metadata/model_settings.config': xml + `<config>
  <object id="2">
    <metadata key="name" value="${name}"/>
    <metadata key="extruder" value="1"/>
${meta}
    <part id="1" subtype="normal_part">
      <metadata key="name" value="${name}"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
    </part>
  </object>
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value=""/>
    <metadata key="locked" value="false"/>
    <model_instance>
      <metadata key="object_id" value="2"/>
      <metadata key="instance_id" value="0"/>
    </model_instance>
  </plate>
</config>`
    });
  }

  return {
    fromGroup,
    saveStl: (triangles, name) => download(stl(triangles), name + '.stl', 'model/stl'),
    async save3mf(triangles, name, print) {
      const response = await fetch('../assets/bambu-a1.json');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      download(project3mf(triangles, name, print, await response.json()), name + '.3mf', 'model/3mf');
    }
  };
})();
