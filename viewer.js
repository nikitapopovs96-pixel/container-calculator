/**
 * Commercial 3D Container Viewer Engine
 * Управление WebGL/Three.js сценой, отрисовка объектов и интерактивность
 */

class ContainerViewer {
    constructor(canvasId) {
        this.domEl = document.getElementById(canvasId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.boxesGroup = null;
        this.ctnWireframe = null;
        this.controls = null;
        
        this.init();
    }

    init() {
        if (!this.domEl) return;

        // 1. Создаем 3D пространство
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xF8FAFC); 

        // 2. Настраиваем камеру обзора
        this.camera = new THREE.PerspectiveCamera(40, this.domEl.clientWidth / 450, 0.1, 100);
        
        // 3. Инициализируем рендерер WebGL
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.domEl.clientWidth, 450);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        this.domEl.innerHTML = ''; 
        this.domEl.appendChild(this.renderer.domElement);

        // 4. Подключаем управление мышью (OrbitControls)
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true; 
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.01; 

        // 5. Выставляем освещение
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
        this.scene.add(ambientLight);
        
        const dirLight = new THREE.DirectionLight(0xffffff, 0.4);
        dirLight.position.set(20, 40, 20);
        this.scene.add(dirLight);

        // 6. Рисуем сетку на полу
        const grid = new THREE.GridHelper(40, 40, 0xCBD5E1, 0xE2E8F0);
        this.scene.add(grid);
        
        this.boxesGroup = new THREE.Group();
        this.scene.add(this.boxesGroup);

        // 7. Цикл обновления картинки (Render Loop)
        const animate = () => {
            requestAnimationFrame(animate);
            this.controls.update();
            this.renderer.render(this.scene, this.camera);
        };
        animate();

        // 8. Ресайз под размеры окна в Tilda
        window.addEventListener('resize', () => {
            if(this.domEl && this.renderer) {
                this.camera.aspect = this.domEl.clientWidth / 450;
                this.camera.updateProjectionMatrix();
                this.renderer.setSize(this.domEl.clientWidth, 450);
            }
        });
    }

    renderContainer(containerData, ctnConfig) {
        if (this.ctnWireframe) this.scene.remove(this.ctnWireframe);
        while (this.boxesGroup.children.length > 0) {
            const obj = this.boxesGroup.children[0];
            obj.geometry.dispose();
            obj.material.dispose();
            this.boxesGroup.remove(obj);
        }

        const l = ctnConfig.l, w = ctnConfig.w, h = ctnConfig.h;

        // Строим каркас контейнера
        const geometry = new THREE.BoxGeometry(l, h, w);
        const edges = new THREE.EdgesGeometry(geometry);
        this.ctnWireframe = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x4964D8, linewidth: 2 }));
        this.ctnWireframe.position.set(0, h / 2, 0);
        this.scene.add(this.ctnWireframe);

        // Наполняем контейнер коробками
        if (containerData && containerData.boxes) {
            containerData.boxes.forEach(b => {
                const boxGeo = new THREE.BoxGeometry(b.l, b.h, b.w);
                const boxMat = new THREE.MeshPhongMaterial({ 
                    color: b.color, 
                    transparent: true, 
                    opacity: 0.88, 
                    shininess: 30 
                });
                
                const mesh = new THREE.Mesh(boxGeo, boxMat);
                mesh.position.set(-l / 2 + b.x + b.l / 2, b.z + b.h / 2, -w / 2 + b.y + b.w / 2);

                const bEdges = new THREE.EdgesGeometry(boxGeo);
                mesh.add(new THREE.LineSegments(bEdges, new THREE.LineBasicMaterial({ color: 0xffffff })));
                
                this.boxesGroup.add(mesh);
            });
        }

        this.controls.target.set(0, h / 2, 0);
        this.camera.position.set(l * 1.1, h * 1.7, w * 2.1);
        this.controls.update();
    }
}