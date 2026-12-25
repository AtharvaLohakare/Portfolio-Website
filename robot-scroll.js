
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

/* =========================================================
   ATHARVA PORTFOLIO — PREMIUM INTERACTIVE 3D ROBOT
   Crisp rendering | Smooth animation | Mouse tracking
   Scroll interaction | Energy effects | Robot companion
========================================================= */

const MODEL_PATH = "./models/robot.glb";
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const stage = document.querySelector("#robot-stage");
const container = document.querySelector("#robot-canvas");

if (stage && container) initRobot();

function initRobot() {

    stage.setAttribute("role", "region");
    stage.setAttribute("aria-label", "Interactive 3D portfolio robot");

    const hud = stage.querySelector(".robot-hud");

    if (hud) {
        hud.innerHTML = `
            <span class="robot-status-dot"></span>
            <span id="robot-status" aria-live="polite">AI CORE ONLINE</span>
        `;
    }

    const statusElement = document.querySelector("#robot-status");

    function setStatus(message) {
        if (statusElement) statusElement.textContent = message;
    }

    /* =====================================================
       1. THREE.JS SCENE
    ===================================================== */

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0, 6.5);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance"
    });

    const pixelRatio = () =>
        Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(container.clientWidth || 400, container.clientHeight || 500);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.setAttribute("aria-label", "Interactive 3D robot");
    renderer.domElement.style.display = "block";

    container.appendChild(renderer.domElement);

    /* =====================================================
       2. PREMIUM LIGHTING
    ===================================================== */

    scene.add(new THREE.HemisphereLight(0xffffff, 0x263b35, 2.2));

    const mainLight = new THREE.DirectionalLight(0xffffff, 3.5);
    mainLight.position.set(4, 6, 5);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(1024, 1024);
    mainLight.shadow.bias = -0.00015;
    scene.add(mainLight);

    const greenLight = new THREE.PointLight(0x087f5b, 30, 12);
    greenLight.position.set(-3, 2, 3);
    scene.add(greenLight);

    const rimLight = new THREE.PointLight(0x8affd2, 25, 12);
    rimLight.position.set(3, 1, -3);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x35c99a, 14, 6);
    coreLight.position.set(0, 0.5, 1.5);
    scene.add(coreLight);

    /* =====================================================
       3. ROBOT MOVEMENT GROUPS
    ===================================================== */

    const scrollGroup = new THREE.Group();
    const lookGroup = new THREE.Group();
    const gestureGroup = new THREE.Group();
    const idleGroup = new THREE.Group();
    const modelPivot = new THREE.Group();

    scene.add(scrollGroup);

    scrollGroup.add(lookGroup);
    lookGroup.add(gestureGroup);
    gestureGroup.add(idleGroup);
    idleGroup.add(modelPivot);

    let robot = null;
    let modelLoaded = false;
    let robotMixer = null;

    /* =====================================================
       4. LOAD AND ENHANCE ROBOT MODEL
    ===================================================== */

    const loader = new GLTFLoader();

    loader.load(
        MODEL_PATH,

        (gltf) => {

            robot = gltf.scene;

            // Play animations included in the GLB, if available.
            if (gltf.animations.length) {
                robotMixer = new THREE.AnimationMixer(robot);

                gltf.animations.forEach((clip) => {
                    robotMixer.clipAction(clip).reset().fadeIn(0.6).play();
                });
            }

            robot.traverse((child) => {

                if (!child.isMesh) return;

                child.castShadow = true;
                child.receiveShadow = true;

                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                materials.forEach((material) => {

                    if (!material) return;

                    [
                        "map",
                        "normalMap",
                        "roughnessMap",
                        "metalnessMap",
                        "emissiveMap",
                        "aoMap"
                    ].forEach((key) => {

                        const texture = material[key];

                        if (texture) {
                            texture.anisotropy = Math.min(
                                renderer.capabilities.getMaxAnisotropy(),
                                8
                            );
                        }
                    });

                    material.needsUpdate = true;
                });
            });

            // Normalize robot dimensions.
            const bounds = new THREE.Box3().setFromObject(robot);

            const size = new THREE.Vector3();
            const center = new THREE.Vector3();

            bounds.getSize(size);
            bounds.getCenter(center);

            const targetHeight = 3.4;

            const scale = targetHeight / Math.max(
                size.x,
                size.y,
                size.z
            );

            robot.scale.setScalar(scale);
            robot.position.copy(center).multiplyScalar(-scale);

            modelPivot.add(robot);

            // Cinematic entrance.
            modelPivot.scale.setScalar(0.9);

            if (window.gsap && !REDUCED_MOTION) {

                window.gsap.to(modelPivot.scale, {
                    x: 1,
                    y: 1,
                    z: 1,
                    duration: 1.2,
                    ease: "back.out(1.5)"
                });

            } else {
                modelPivot.scale.setScalar(1);
            }

            // Automatically frame the robot.
            const fov = THREE.MathUtils.degToRad(camera.fov);

            const distance =
                targetHeight / (2 * Math.tan(fov / 2)) * 1.25;

            camera.position.set(0, 0.05, Math.max(distance, 4.8));
            camera.lookAt(0, 0, 0);

            modelLoaded = true;

            setStatus("AI CORE ONLINE");

            console.log("Premium robot loaded successfully.");
        },

        (progress) => {

            if (progress.total > 0) {
                const percent = Math.round(
                    progress.loaded / progress.total * 100
                );

                setStatus(`LOADING ROBOT ${percent}%`);
            }
        },

        (error) => {

            console.error("Robot loading failed:", error);
            setStatus("MODEL LOAD ERROR");
        }
    );

    /* =====================================================
       5. ANIMATED ENERGY RINGS
    ===================================================== */

    const ringGroup = new THREE.Group();
    scene.add(ringGroup);

    const ringColors = [
        0x087f5b,
        0x35c99a,
        0x8affd2
    ];

    const rings = [];

    for (let i = 0; i < 3; i++) {

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                1.35 + i * 0.17,
                0.009,
                8,
                120
            ),

            new THREE.MeshBasicMaterial({
                color: ringColors[i],
                transparent: true,
                opacity: 0.3 - i * 0.06
            })
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = -1.35 + i * 0.09;

        ringGroup.add(ring);
        rings.push(ring);
    }

    /* =====================================================
       6. FLOATING PARTICLES
    ===================================================== */

    const particleCount = window.innerWidth <= 600 ? 55 : 120;

    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {

        positions[i * 3] = (Math.random() - 0.5) * 5;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x35c99a,
        size: 0.025,
        transparent: true,
        opacity: 0.7
    });

    const particles = new THREE.Points(
        particleGeometry,
        particleMaterial
    );

    scene.add(particles);

    /* =====================================================
       7. MOUSE TRACKING
    ===================================================== */

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    const desktopPointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (desktopPointer && !REDUCED_MOTION) {

        stage.addEventListener("pointermove", (event) => {

            const rect = stage.getBoundingClientRect();

            pointerTarget.x = THREE.MathUtils.clamp(
                ((event.clientX - rect.left) / rect.width) * 2 - 1,
                -1,
                1
            );

            pointerTarget.y = THREE.MathUtils.clamp(
                ((event.clientY - rect.top) / rect.height) * 2 - 1,
                -1,
                1
            );
        });

        stage.addEventListener("pointerleave", () => {
            pointerTarget.x = 0;
            pointerTarget.y = 0;
        });
    }

    /* =====================================================
       8. ROBOT COMPANION
    ===================================================== */

    const companion = document.createElement("div");

    companion.className = "robot-companion";
    companion.id = "robotCompanion";
    companion.hidden = true;

    companion.innerHTML = `
        <div class="robot-companion-header">
            <div>
                <span class="robot-companion-eyebrow">PORTFOLIO ROBOT</span>
                <h3>Hey there! 👋</h3>
            </div>

            <button type="button"
                class="robot-companion-close"
                aria-label="Close robot companion">&times;</button>
        </div>

        <p class="robot-companion-message" aria-live="polite">
            I'm Atharva's interactive portfolio guide.
            What would you like to explore?
        </p>

        <div class="robot-companion-actions">
            <button type="button" data-robot-action="about">About Atharva</button>
            <button type="button" data-robot-action="skills">Skills</button>
            <button type="button" data-robot-action="projects">Projects</button>
            <button type="button" data-robot-action="education">Education</button>
            <button type="button" data-robot-action="contact">Contact</button>
        </div>

        <div class="robot-companion-footer">
            <span class="robot-status-dot"></span>
            LOCAL PORTFOLIO GUIDE ONLINE
        </div>
    `;

    stage.appendChild(companion);

    const companionMessage = companion.querySelector(
        ".robot-companion-message"
    );

    const companionClose = companion.querySelector(
        ".robot-companion-close"
    );

    const greetingButton = document.createElement("button");

    greetingButton.type = "button";
    greetingButton.className = "robot-interact-button";
    greetingButton.textContent = "Meet the robot";
    greetingButton.setAttribute("aria-expanded", "false");
    greetingButton.setAttribute("aria-controls", "robotCompanion");

    stage.appendChild(greetingButton);

    function openCompanion() {

        companion.hidden = false;

        greetingButton.setAttribute("aria-expanded", "true");
        greetingButton.textContent = "Close guide";

        setStatus("VISITOR DETECTED");

        if (modelLoaded && window.gsap && !REDUCED_MOTION) {

            window.gsap.fromTo(
                gestureGroup.rotation,
                { z: -0.06 },
                {
                    z: 0.06,
                    duration: 0.22,
                    yoyo: true,
                    repeat: 3,
                    ease: "sine.inOut",
                    onComplete: () => {
                        gestureGroup.rotation.z = 0;
                    }
                }
            );
        }
    }

    function closeCompanion() {

        companion.hidden = true;

        greetingButton.setAttribute("aria-expanded", "false");
        greetingButton.textContent = "Meet the robot";

        setStatus(getCurrentSectionStatus());
    }

    greetingButton.addEventListener("click", () => {

        if (companion.hidden) {
            openCompanion();
        } else {
            closeCompanion();
        }
    });

    companionClose.addEventListener("click", closeCompanion);

    /* =====================================================
       9. COMPANION RESPONSES
    ===================================================== */

    const robotAnswers = {

        about:
            "Atharva Lohakare is a Computer Science and Engineering student specializing in Artificial Intelligence and Machine Learning.",

        skills:
            "Atharva is exploring Python, C, JavaScript, HTML, CSS, SQL, Artificial Intelligence and Machine Learning.",

        projects:
            "Explore Cognidocs, AI-Powered Lost & Found Matcher, LogiSense AI, CIS Attendance and Student Management System.",

        education:
            "Atharva is pursuing B.Tech in Computer Science and Engineering with an AI & ML specialization at G H Raisoni College of Engineering.",

        contact:
            "Visit the Contact section to connect with Atharva for collaborations and opportunities."
    };

    const sectionTargets = {
        about: "#about",
        skills: "#skills",
        projects: "#project",
        education: "#education",
        contact: "#contact"
    };

    companion.querySelectorAll("[data-robot-action]").forEach((button) => {

        button.addEventListener("click", () => {

            const action = button.dataset.robotAction;

            companionMessage.textContent = robotAnswers[action];

            setStatus(`EXPLORING ${action.toUpperCase()}`);

            const target = document.querySelector(sectionTargets[action]);

            if (target) {
                target.scrollIntoView({
                    behavior: REDUCED_MOTION ? "auto" : "smooth",
                    block: "start"
                });
            }
        });
    });

    renderer.domElement.addEventListener("click", () => {

        if (companion.hidden) openCompanion();
    });

    /* =====================================================
       10. SECTION AWARENESS
    ===================================================== */

    const sectionNames = {

        home: "SYSTEM ONLINE",
        about: "ABOUT ATHARVA",
        journey: "LEARNING JOURNEY",
        skills: "SKILLS DATABASE",
        education: "EDUCATION MODULE",
        project: "PROJECT ARCHIVE",
        contact: "CONTACT CHANNEL",
        terminal: "DEVELOPER TERMINAL"
    };

    let currentSection = "home";

    function getCurrentSectionStatus() {
        return sectionNames[currentSection] || "SYSTEM ONLINE";
    }

    function updateSection(sectionId) {

        if (!sectionNames[sectionId]) return;

        currentSection = sectionId;

        if (companion.hidden) {
            setStatus(getCurrentSectionStatus());
        }
    }

    const sectionElements = [
        "home",
        "about",
        "journey",
        "skills",
        "education",
        "project",
        "contact",
        "terminal"
    ]
        .map(id => document.getElementById(id))
        .filter(Boolean);

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries) => {

            const visible = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

            if (visible.length) {
                updateSection(visible[0].target.id);
            }

        }, {
            rootMargin: "-25% 0px -55% 0px",
            threshold: [0, 0.1, 0.25, 0.5]
        });

        sectionElements.forEach(section => observer.observe(section));
    }

    /* =====================================================
       11. GSAP SCROLL ANIMATION
    ===================================================== */

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (gsap && ScrollTrigger) {

        gsap.registerPlugin(ScrollTrigger);

        if (!REDUCED_MOTION) {

            gsap.timeline({
                scrollTrigger: {
                    trigger: document.body,
                    start: "top top",
                    end: "bottom bottom",
                    scrub: 1.4,
                    invalidateOnRefresh: true
                }
            })
                .to(scrollGroup.rotation, {
                    y: Math.PI * 2,
                    ease: "none"
                }, 0)

                .to(scrollGroup.position, {
                    y: -0.35,
                    ease: "none"
                }, 0);
        }

        sectionElements.forEach(section => {

            ScrollTrigger.create({
                trigger: section,
                start: "top 55%",
                end: "bottom 45%",
                onEnter: () => updateSection(section.id),
                onEnterBack: () => updateSection(section.id)
            });
        });

        ScrollTrigger.refresh();
    }

    /* =====================================================
       12. MAIN ANIMATION LOOP
    ===================================================== */

    const clock = new THREE.Clock();

    let isPageVisible = !document.hidden;

    function animate() {

        requestAnimationFrame(animate);

        if (!isPageVisible) return;

        const elapsed = clock.getElapsedTime();
        const delta = Math.min(clock.getDelta(), 0.05);

        if (!REDUCED_MOTION) {

            // Smooth head/body tracking.
            pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.055;
            pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.055;

            lookGroup.rotation.y = pointerCurrent.x * 0.22;
            lookGroup.rotation.x = -pointerCurrent.y * 0.12;

            // Floating and breathing.
            idleGroup.position.y = Math.sin(elapsed * 1.25) * 0.065;
            idleGroup.rotation.z = Math.sin(elapsed * 0.7) * 0.018;
            idleGroup.rotation.y = Math.sin(elapsed * 0.48) * 0.035;

            // GLB animations.
            if (robotMixer) robotMixer.update(delta);

            // Energy rings.
            ringGroup.rotation.y = elapsed * 0.16;
            ringGroup.rotation.x = Math.sin(elapsed * 0.55) * 0.045;

            ringGroup.scale.setScalar(
                1 + Math.sin(elapsed * 1.35) * 0.018
            );

            rings.forEach((ring, index) => {

                ring.material.opacity =
                    0.22 + Math.sin(elapsed * 1.4 + index) * 0.08;
            });

            // Core energy pulse.
            coreLight.intensity = 10 + Math.sin(elapsed * 2) * 2.5;

            // Floating particles.
            particles.rotation.y = elapsed * 0.025;
        }

        renderer.render(scene, camera);
    }

    animate();

    /* =====================================================
       13. RESPONSIVE RESIZE
    ===================================================== */

    function resizeRenderer() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.fov = window.innerWidth <= 600 ? 42 : 36;

        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
        renderer.setPixelRatio(pixelRatio());
    }

    window.addEventListener("resize", resizeRenderer);

    if ("ResizeObserver" in window) {

        const resizeObserver = new ResizeObserver(resizeRenderer);
        resizeObserver.observe(container);
    }

    resizeRenderer();

    /* =====================================================
       14. PERFORMANCE & ACCESSIBILITY
    ===================================================== */

    document.addEventListener("visibilitychange", () => {
        isPageVisible = !document.hidden;
    });

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape" && !companion.hidden) {
            closeCompanion();
        }
    });

    console.log("Premium robot interaction system initialized.");
}
