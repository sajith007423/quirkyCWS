import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Upload, ZoomIn, ZoomOut, RotateCcw, Play, Pause } from 'lucide-react';

export default function Pocket3DBox({ element, isSelected, onUpdate }) {
  const mountRef = useRef(null);
  const inputRef = useRef(null);
  const stateRef = useRef({
    renderer: null,
    scene: null,
    camera: null,
    model: null,
    frameId: null,
    baseScale: 1,
    animatedRotation: 0
  });
  const contentRef = useRef(null);

  const content = {
    modelData: '',
    modelName: '',
    zoom: 1,
    modelRotation: 0,
    animate: false,
    ...(typeof element.content === 'object' && element.content ? element.content : {})
  };
  contentRef.current = content;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.2, 3.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x667085, 2.2);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.8);
    key.position.set(3, 4, 5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x8b5cf6, 1.2);
    fill.position.set(-3, 2, 3);
    scene.add(fill);

    stateRef.current = { renderer, scene, camera, model: null, frameId: null, baseScale: 1, animatedRotation: 0 };

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const animateFrame = () => {
      const current = stateRef.current;
      const liveContent = contentRef.current || content;
      if (current.model) {
        if (liveContent.animate) {
          current.animatedRotation += 0.015;
        } else {
          current.animatedRotation = 0;
        }
        current.model.rotation.y = ((liveContent.modelRotation || 0) * Math.PI / 180) + current.animatedRotation;
        current.model.scale.setScalar(current.baseScale * (liveContent.zoom || 1));
      }
      renderer.render(scene, camera);
      stateRef.current.frameId = requestAnimationFrame(animateFrame);
    };

    animateFrame();

    return () => {
      observer.disconnect();
      if (stateRef.current.frameId) cancelAnimationFrame(stateRef.current.frameId);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const current = stateRef.current;
    if (!current.scene || !content.modelData) {
      if (current.model) {
        current.scene.remove(current.model);
        current.model = null;
      }
      return undefined;
    }

    let objectUrl = null;
    let cancelled = false;
    const loader = new GLTFLoader();

    fetch(content.modelData)
      .then(res => res.blob())
      .then(blob => {
        if (cancelled) return null;
        objectUrl = URL.createObjectURL(blob);
        return new Promise((resolve, reject) => {
          loader.load(objectUrl, resolve, undefined, reject);
        });
      })
      .then(gltf => {
        if (cancelled || !gltf) return;
        if (current.model) current.scene.remove(current.model);

        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.position.sub(center);
        current.baseScale = 2.85 / maxDim;
        current.animatedRotation = 0;
        model.scale.setScalar(current.baseScale * (contentRef.current?.zoom || 1));
        model.rotation.y = (content.modelRotation || 0) * Math.PI / 180;
        current.scene.add(model);
        current.model = model;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [content.modelData]);

  useEffect(() => {
    const model = stateRef.current.model;
    if (!model) return;
    model.scale.setScalar(stateRef.current.baseScale * (content.zoom || 1));
    model.rotation.y = (content.modelRotation || 0) * Math.PI / 180;
  }, [content.zoom, content.modelRotation]);

  const handleModelUpload = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      onUpdate({
        modelData: loadEvent.target.result,
        modelName: file.name
      });
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div className="pocket-3d-box">
      <div className="pocket-3d-stage" ref={mountRef}>
        {!content.modelData && (
          <button
            type="button"
            className="pocket-3d-empty"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            <Upload size={16} />
            <span>Upload .glb model</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".glb,model/gltf-binary"
        onChange={handleModelUpload}
        style={{ display: 'none' }}
      />

      {isSelected && (
        <div className="pocket-3d-controls" onMouseDown={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => inputRef.current?.click()} title="Upload GLB">
            <Upload size={13} />
          </button>
          <button type="button" onClick={() => onUpdate({ zoom: Math.min(3, (content.zoom || 1) + 0.15) })} title="Zoom in">
            <ZoomIn size={13} />
          </button>
          <button type="button" onClick={() => onUpdate({ zoom: Math.max(0.3, (content.zoom || 1) - 0.15) })} title="Zoom out">
            <ZoomOut size={13} />
          </button>
          <button type="button" onClick={() => onUpdate({ modelRotation: ((content.modelRotation || 0) + 30) % 360 })} title="Rotate model">
            <RotateCcw size={13} />
          </button>
          <button type="button" onClick={() => onUpdate({ animate: !content.animate })} title="Toggle rotation animation">
            {content.animate ? <Pause size={13} /> : <Play size={13} />}
          </button>
          {content.modelName && <span>{content.modelName}</span>}
        </div>
      )}
    </div>
  );
}
