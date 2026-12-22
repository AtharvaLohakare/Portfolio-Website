
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

// ========================================
// CONFIGURATION
// ========================================

const MODEL_PATH = "./models/robot.glb";

const stage = document.querySelector("#robot-stage");
const container = document.querySelector("#robot-canvas");

if (!stage || !container) {
    console.warn("Robot stage or canvas container not found.");
} else {
    initRobot();
}

function initRobot() {

    // ========================================
    // SCENE
    // ========================================

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        35,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(0, 1.5, 7);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    // ========================================
    // LIGHTING
    // ========================================

    scene.add(
        new THREE.HemisphereLight(0xffffff, 0x263b35, 2.2)
    );

    const mainLight = new THREE.DirectionalLight(0xffffff, 3);
    mainLight.position.set(4, 6, 5);
    scene.add(mainLight);

    const greenLight = new THREE.PointLight(0x087f5b, 30, 12);
    greenLight.position.set(-3, 2, 3);
    scene.add(greenLight);

    const rimLight = new THREE.PointLight(0x8affd2, 20, 10);
    rimLight.position.set(3, 1, -3);
    scene.add(rimLight);

    // ========================================
    // ROBOT MODEL
    // ========================================

    const robotGroup = new THREE.Group();
    scene.add(robotGroup);

    let robot = null;
    let modelLoaded = false;

    const loader = new GLTFLoader();

    loader.load(
        MODEL_PATH,

        (gltf) => {

            robot = gltf.scene;

            // Enable shadows and correct materials
            robot.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;

                    if (child.material) {
                        child.material.needsUpdate = true;
                    }
                }
            });

            // Calculate model dimensions
            const box = new THREE.Box3().setFromObject(robot);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();

            box.getSize(size);
            box.getCenter(center);

            // Center model
            robot.position.sub(center);

            // Normalize model size
            const maxDimension = Math.max(size.x, size.y, size.z);

            const targetHeight = 3.5;
            const scale = targetHeight / maxDimension;

            robot.scale.setScalar(scale);

            robotGroup.add(robot);

            // Frame camera around robot
            camera.position.set(0, 0.15, 6.8);
            camera.lookAt(0, 0, 0);

            modelLoaded = true;

            console.log("Robot GLB loaded successfully.");
        },

        undefined,

        (error) => {
            console.error("Could not load robot GLB:", error);
            container.innerHTML =
                '<p style="color:#087F5B;text-align:center;">Robot model could not be loaded. Check models/robot.glb.</p>';
        }
    );

    // ========================================
    // DECORATIVE ENERGY RINGS
    // ========================================

    const ringGroup = new THREE.Group();
    scene.add(ringGroup);

    const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0x087f5b,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });

    for (let i = 0; i < 3; i++) {

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                1.35 + i * 0.18,
                0.008,
                8,
                100
            ),
            ringMaterial.clone()
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = -1.25 + i * 0.08;

        ringGroup.add(ring);
    }

    // ========================================
    // PARTICLES
    // ========================================

    const particleCount = 120;
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] = (Math.random() - 0.5) * 5;
        particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
        particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(particlePositions, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x087f5b,
        size: 0.025,
        transparent: true,
        opacity: 0.6
    });

    const particles = new THREE.Points(
        particleGeometry,
        particleMaterial
    );

    scene.add(particles);

    // ========================================
    // GSAP SCROLL ANIMATION
    // ========================================

    if (window.gsap && window.ScrollTrigger) {

        gsap.registerPlugin(ScrollTrigger);

        const sections = [
            "#home",
            "#about",
            "#journey",
            "#skills",
            "#education",
            "#project",
            "#contact"
        ];

        const existingSections = sections
            .map(selector => document.querySelector(selector))
            .filter(Boolean);

        const scrollTimeline = gsap.timeline({
            scrollTrigger: {
                trigger: document.body,
                start: "top top",
                end: "bottom bottom",
                scrub: 1.5
            }
        });

        // Robot rotation throughout the website
        scrollTimeline.to(robotGroup.rotation, {
            y: Math.PI * 2,
            x: 0.12,
            ease: "none"
        }, 0);

        // Robot vertical movement
        scrollTimeline.to(robotGroup.position, {
            y: -0.35,
            ease: "none"
        }, 0);

        // Slight camera movement
        scrollTimeline.to(camera.position, {
            z: 6.1,
            ease: "none"
        }, 0);

        // Update robot status for each section
        const status = document.querySelector(".robot-status");

        existingSections.forEach((section, index) => {

            ScrollTrigger.create({
                trigger: section,
                start: "top center",
                end: "bottom center",

                onEnter: () => {
                    if (status) {
                        status.textContent =
                            getSectionName(section.id);
                    }
                },

                onEnterBack: () => {
                    if (status) {
                        status.textContent =
                            getSectionName(section.id);
                    }
                }
            });

        });

    } else {
        console.warn("GSAP or ScrollTrigger is missing.");
    }

    // ========================================
    // ANIMATION LOOP
    // ========================================

    const clock = new THREE.Clock();

    function animate() {

        requestAnimationFrame(animate);

        const elapsed = clock.getElapsedTime();

        // Gentle idle movement
        if (modelLoaded) {
            robotGroup.position.y +=
                Math.sin(elapsed * 1.3) * 0.0008;

            robotGroup.rotation.y += 0.0008;
        }

        // Energy rings
        ringGroup.rotation.y = elapsed * 0.15;

        // Floating particles
        particles.rotation.y = elapsed * 0.025;

        renderer.render(scene, camera);
    }

    animate();

    // ========================================
    // RESPONSIVE RESIZE
    // ========================================

    function resizeRenderer() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 2)
        );
    }

    window.addEventListener("resize", resizeRenderer);

    if (window.ResizeObserver) {
        const resizeObserver = new ResizeObserver(resizeRenderer);
        resizeObserver.observe(container);
    }

}

// ========================================
// SECTION NAMES
// ========================================

function getSectionName(id) {

    const names = {
        home: "SYSTEM ONLINE",
        about: "ABOUT ME",
        journey: "MY JOURNEY",
        skills: "SKILLS",
        education: "EDUCATION",
        project: "PROJECTS",
        contact: "CONTACT"
    };

    return names[id] || "SYSTEM ONLINE";
}
