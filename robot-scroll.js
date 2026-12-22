
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

/* =========================================================
   ATHARVA PORTFOLIO — INTERACTIVE ROBOT
   Mouse tracking, section awareness, companion and 3D effects
========================================================= */

const MODEL_PATH = "./models/robot.glb";
const REDUCED_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const stage = document.querySelector("#robot-stage");
const container = document.querySelector("#robot-canvas");

if (stage && container) {
    initRobot();
} else {
    console.warn("Robot stage or canvas container was not found.");
}

function initRobot() {
    /* -----------------------------------------------------
       1. ACCESSIBLE ROBOT HUD
    ----------------------------------------------------- */

    stage.setAttribute("aria-hidden", "false");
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
        if (statusElement) {
            statusElement.textContent = message;
        }
    }

    /* -----------------------------------------------------
       2. THREE.JS SCENE
    ----------------------------------------------------- */

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        36,
        1,
        0.1,
        100
    );

    camera.position.set(0, 0, 6.5);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(
        container.clientWidth || 400,
        container.clientHeight || 500
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    /* -----------------------------------------------------
       3. LIGHTING
    ----------------------------------------------------- */

    scene.add(
        new THREE.HemisphereLight(
            0xffffff,
            0x263b35,
            2.1
        )
    );

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        3
    );

    mainLight.position.set(4, 6, 5);
    scene.add(mainLight);

    const greenLight = new THREE.PointLight(
        0x087f5b,
        28,
        12
    );

    greenLight.position.set(-3, 2, 3);
    scene.add(greenLight);

    const rimLight = new THREE.PointLight(
        0x8affd2,
        20,
        10
    );

    rimLight.position.set(3, 1, -3);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(
        0x35c99a,
        12,
        5
    );

    coreLight.position.set(0, 0.5, 1.5);
    scene.add(coreLight);

    /* -----------------------------------------------------
       4. SEPARATE MOVEMENT GROUPS
       Keeps scroll, mouse and idle animation independent.
    ----------------------------------------------------- */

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

    /* -----------------------------------------------------
       5. LOAD GLB MODEL
    ----------------------------------------------------- */

    const loader = new GLTFLoader();

    loader.load(
        MODEL_PATH,

        (gltf) => {
            robot = gltf.scene;

            robot.traverse((child) => {
                if (!child.isMesh) return;

                child.castShadow = true;
                child.receiveShadow = true;

                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                materials.forEach((material) => {
                    if (material) {
                        material.needsUpdate = true;
                    }
                });
            });

            // Calculate the model's original dimensions.
            const bounds = new THREE.Box3().setFromObject(robot);

            const size = new THREE.Vector3();
            const center = new THREE.Vector3();

            bounds.getSize(size);
            bounds.getCenter(center);

            // Normalize the model to a consistent height.
            const targetHeight = 3.4;

            const scale = targetHeight / Math.max(
                size.x,
                size.y,
                size.z
            );

            robot.scale.setScalar(scale);

            // Center correctly after applying scale.
            robot.position.copy(center).multiplyScalar(-scale);

            modelPivot.add(robot);

            // Frame the model based on its actual dimensions.
            const verticalFov = THREE.MathUtils.degToRad(camera.fov);

            const distance = (
                targetHeight /
                (2 * Math.tan(verticalFov / 2))
            ) * 1.25;

            camera.position.set(0, 0.05, Math.max(distance, 4.8));
            camera.lookAt(0, 0, 0);

            modelLoaded = true;

            setStatus("AI CORE ONLINE");

            console.log("Interactive robot loaded successfully.");
        },

        (progress) => {
            if (progress.total > 0) {
                const percent = Math.round(
                    (progress.loaded / progress.total) * 100
                );

                setStatus(`LOADING ROBOT ${percent}%`);
            }
        },

        (error) => {
            console.error("Robot GLB loading failed:", error);
            setStatus("MODEL LOAD ERROR");
        }
    );

    /* -----------------------------------------------------
       6. ENERGY RINGS
    ----------------------------------------------------- */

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
                100
            ),
            new THREE.MeshBasicMaterial({
                color: ringColors[i],
                transparent: true,
                opacity: 0.3 - i * 0.06,
                side: THREE.DoubleSide
            })
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = -1.35 + i * 0.09;

        ringGroup.add(ring);
        rings.push(ring);
    }

    /* -----------------------------------------------------
       7. FLOATING PARTICLES
    ----------------------------------------------------- */

    const particleCount = window.innerWidth <= 600 ? 55 : 110;

    const particlePositions = new Float32Array(
        particleCount * 3
    );

    for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] =
            (Math.random() - 0.5) * 5;

        particlePositions[i * 3 + 1] =
            (Math.random() - 0.5) * 6;

        particlePositions[i * 3 + 2] =
            (Math.random() - 0.5) * 3;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(particlePositions, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x35c99a,
        size: 0.025,
        transparent: true,
        opacity: 0.65
    });

    const particles = new THREE.Points(
        particleGeometry,
        particleMaterial
    );

    scene.add(particles);

    /* -----------------------------------------------------
       8. MOUSE TRACKING
    ----------------------------------------------------- */

    const pointerTarget = {
        x: 0,
        y: 0
    };

    const pointerCurrent = {
        x: 0,
        y: 0
    };

    const desktopPointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (desktopPointer && !REDUCED_MOTION) {
        stage.addEventListener("pointermove", (event) => {
            const rect = stage.getBoundingClientRect();

            const x = (
                (event.clientX - rect.left) / rect.width
            ) * 2 - 1;

            const y = (
                (event.clientY - rect.top) / rect.height
            ) * 2 - 1;

            pointerTarget.x = THREE.MathUtils.clamp(x, -1, 1);
            pointerTarget.y = THREE.MathUtils.clamp(y, -1, 1);
        });

        stage.addEventListener("pointerleave", () => {
            pointerTarget.x = 0;
            pointerTarget.y = 0;
        });
    }

    /* -----------------------------------------------------
       9. ROBOT COMPANION PANEL
    ----------------------------------------------------- */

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

            <button
                type="button"
                class="robot-companion-close"
                aria-label="Close robot companion"
            >&times;</button>
        </div>

        <p class="robot-companion-message" aria-live="polite">
            I'm Atharva's interactive portfolio guide.
            What would you like to explore?
        </p>

        <div class="robot-companion-actions">
            <button type="button" data-robot-action="about">
                About Atharva
            </button>

            <button type="button" data-robot-action="skills">
                Skills
            </button>

            <button type="button" data-robot-action="projects">
                Projects
            </button>

            <button type="button" data-robot-action="education">
                Education
            </button>

            <button type="button" data-robot-action="contact">
                Contact
            </button>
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
    greetingButton.setAttribute(
        "aria-expanded",
        "false"
    );

    greetingButton.setAttribute(
        "aria-controls",
        "robotCompanion"
    );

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

    /* -----------------------------------------------------
       10. PORTFOLIO KNOWLEDGE / COMPANION RESPONSES
    ----------------------------------------------------- */

    const robotAnswers = {
        about:
            "Atharva Lohakare is a Computer Science and Engineering student specializing in Artificial Intelligence and Machine Learning at G H Raisoni College of Engineering, Nagpur. He enjoys learning through practical projects.",

        skills:
            "Atharva is exploring Python, C, JavaScript, HTML, CSS, SQL, Artificial Intelligence and Machine Learning. He is continuously developing his programming skills.",

        projects:
            "His featured projects include Cognidocs, an AI-powered document assistant; an AI-Powered Lost & Found Matcher; LogiSense AI; CIS Attendance; and a Student Management System.",

        education:
            "Atharva completed Class 10 in 2023 and Class 12 in 2025. He is pursuing a B.Tech in Computer Science and Engineering with an AI & ML specialization at G H Raisoni College of Engineering.",

        contact:
            "You can contact Atharva through the Contact section of this portfolio. He is open to interesting ideas, collaborations and opportunities."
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

            companionMessage.textContent =
                robotAnswers[action] || "Let's explore the portfolio!";

            setStatus(`EXPLORING ${action.toUpperCase()}`);

            const target = document.querySelector(
                sectionTargets[action]
            );

            if (target) {
                target.scrollIntoView({
                    behavior: REDUCED_MOTION ? "auto" : "smooth",
                    block: "start"
                });
            }
        });
    });

    // Clicking the 3D canvas also opens the companion.
    renderer.domElement.addEventListener("click", () => {
        if (companion.hidden) {
            openCompanion();
        }
    });

    /* -----------------------------------------------------
       11. SECTION AWARENESS
    ----------------------------------------------------- */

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
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            b.intersectionRatio - a.intersectionRatio
                    );

                if (visible.length > 0) {
                    updateSection(visible[0].target.id);
                }
            },
            {
                root: null,
                rootMargin: "-25% 0px -55% 0px",
                threshold: [0, 0.1, 0.25, 0.5]
            }
        );

        sectionElements.forEach((section) => {
            sectionObserver.observe(section);
        });
    }

    /* -----------------------------------------------------
       12. SCROLL-BASED 3D STORYTELLING
    ----------------------------------------------------- */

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
                .to(
                    scrollGroup.rotation,
                    {
                        y: Math.PI * 2,
                        ease: "none"
                    },
                    0
                )
                .to(
                    scrollGroup.position,
                    {
                        y: -0.35,
                        ease: "none"
                    },
                    0
                );
        }

        sectionElements.forEach((section) => {
            ScrollTrigger.create({
                trigger: section,
                start: "top 55%",
                end: "bottom 45%",

                onEnter: () => updateSection(section.id),
                onEnterBack: () => updateSection(section.id)
            });
        });

        ScrollTrigger.refresh();
    } else {
        console.warn(
            "GSAP or ScrollTrigger is unavailable. Scroll animation is disabled."
        );
    }

    /* -----------------------------------------------------
       13. ANIMATION LOOP
    ----------------------------------------------------- */

    const clock = new THREE.Clock();

    let animationFrame = null;
    let isPageVisible = !document.hidden;

    function animate() {
        animationFrame = requestAnimationFrame(animate);

        if (!isPageVisible) return;

        const elapsed = clock.getElapsedTime();

        if (!REDUCED_MOTION) {
            // Smooth cursor following.
            pointerCurrent.x += (
                pointerTarget.x - pointerCurrent.x
            ) * 0.055;

            pointerCurrent.y += (
                pointerTarget.y - pointerCurrent.y
            ) * 0.055;

            lookGroup.rotation.y = pointerCurrent.x * 0.22;
            lookGroup.rotation.x = -pointerCurrent.y * 0.12;

            // Natural idle floating without cumulative drift.
            idleGroup.position.y = Math.sin(elapsed * 1.25) * 0.045;

            idleGroup.rotation.z = Math.sin(elapsed * 0.7) * 0.012;

            // Small energy-ring movement.
            ringGroup.rotation.y = elapsed * 0.16;

            rings.forEach((ring, index) => {
                ring.material.opacity =
                    0.22 + Math.sin(elapsed * 1.4 + index) * 0.08;
            });

            // Core light breathing.
            coreLight.intensity =
                10 + Math.sin(elapsed * 2) * 2.5;

            particles.rotation.y = elapsed * 0.025;
        }

        renderer.render(scene, camera);
    }

    animate();

    /* -----------------------------------------------------
       14. RESPONSIVE RESIZE
    ----------------------------------------------------- */

    function resizeRenderer() {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.fov = window.innerWidth <= 600 ? 42 : 36;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );
    }

    window.addEventListener("resize", resizeRenderer);

    if ("ResizeObserver" in window) {
        const resizeObserver = new ResizeObserver(resizeRenderer);
        resizeObserver.observe(container);
    }

    resizeRenderer();

    /* -----------------------------------------------------
       15. PERFORMANCE: PAUSE WHEN TAB IS HIDDEN
    ----------------------------------------------------- */

    document.addEventListener("visibilitychange", () => {
        isPageVisible = !document.hidden;
    });

    /* -----------------------------------------------------
       16. KEYBOARD SUPPORT
    ----------------------------------------------------- */

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !companion.hidden) {
            closeCompanion();
        }
    });

    console.log("Robot interaction system initialized.");
}
