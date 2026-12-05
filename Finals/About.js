
const menu = document.querySelector("#mobile-menu") || document.querySelector("#mobileMenu");
const menuLinks = document.querySelector(".navbar-menu");

if (menu && menuLinks) {
    menu.addEventListener("click", function () {
        menuLinks.classList.toggle("open");
    });

    document.querySelectorAll(".navbar-links, .navbar-btn a").forEach(link => {
        link.addEventListener("click", function () {
            menuLinks.classList.remove("open");
        });
    });
}


document.querySelectorAll(".character").forEach(character => {
    const image = character.querySelector("img");
    if (!image) return;

    let rotY = 0, rotX = 0;
    let velY = 0, velX = 0;
    let lastX = 0, lastY = 0;
    let dragging = false;
    let squashX = 1, squashY = 1;

    function animate(time) {
        if (dragging) {
            velY *= 0.85;
        } else {
            const target = Math.round(rotY / 360) * 360;
            velY += (target - rotY) * 0.03;
            velY *= 0.92;
            rotY += velY;

            velX += (0 - rotX) * 0.08;
            velX *= 0.85;
            rotX += velX;
        }

        const speed = Math.abs(velY);
        const targetY = 1 + Math.min(speed * 0.012, 0.18);
        const targetX = 1 - Math.min(speed * 0.010, 0.14);
        squashY += (targetY - squashY) * 0.25;
        squashX += (targetX - squashX) * 0.25;

        const bob = Math.sin(time / 1000 * 1.6) * 8;

        image.style.transform =
            `translateY(${bob}px) scale(${squashX}, ${squashY}) rotateY(${rotY}deg) rotateX(${rotX}deg)`;

        character.style.setProperty("--glow", Math.min(speed / 25, 1));
        character.style.setProperty("--sh", (1 - bob / 60).toFixed(3));

        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);

    character.addEventListener("pointerdown", function (e) {
        dragging = true;
        velY = 0;
        velX = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        character.setPointerCapture(e.pointerId);
    });

    character.addEventListener("pointermove", function (e) {
        if (!dragging) return;

        const moveX = e.clientX - lastX;
        const moveY = e.clientY - lastY;

        velY = moveX * 0.8;
        rotY += moveX * 0.8;

        velX = -moveY * 0.3;
        rotX -= moveY * 0.3;
        rotX = Math.max(-20, Math.min(20, rotX));

        lastX = e.clientX;
        lastY = e.clientY;
    });

    function stopDragging() {
        dragging = false;
    }

    character.addEventListener("pointerup", stopDragging);
    character.addEventListener("pointercancel", stopDragging);
});


const hero = document.querySelector(".hero");
if (hero) {
    hero.addEventListener("mousemove", function (e) {
        const rect = hero.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        hero.style.setProperty("--mouse-x", `${x}px`);
        hero.style.setProperty("--mouse-y", `${y}px`);
    });

    hero.addEventListener("mouseleave", function () {
        hero.style.setProperty("--mouse-x", "50%");
        hero.style.setProperty("--mouse-y", "50%");
    });
}


const sections = document.querySelectorAll("#home, #about, #contact");
const navLinks = document.querySelectorAll(".navbar-links");

if (sections.length && navLinks.length) {
    window.addEventListener("scroll", function () {
        let current = "";

        sections.forEach(section => {
            const sectionTop = section.offsetTop - 120;
            const sectionHeight = section.offsetHeight;

            if (window.scrollY >= sectionTop &&
                window.scrollY < sectionTop + sectionHeight) {
                current = section.getAttribute("id");
            }
        });

        navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === "#" + current) {
                link.classList.add("active");
            }
        });
    });
}