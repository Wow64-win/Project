(function () {
    "use strict";

    const menu = document.querySelector("#mobile-menu");
    const menuLinks = document.querySelector(".navbar-menu");

    if (menu && menuLinks) {
        menu.addEventListener("click", function () {
            const isOpen = menu.classList.toggle("open");
            menuLinks.classList.toggle("open");
            menu.setAttribute("aria-expanded", String(isOpen));
        });
        document.querySelectorAll(".navbar-links, .navbar-btn a").forEach(function (link) {
            link.addEventListener("click", function () {
                menu.classList.remove("open");
                menuLinks.classList.remove("open");
                menu.setAttribute("aria-expanded", "false");
            });
        });
    }

    document.querySelectorAll(".character").forEach(function (character) {
        const image = character.querySelector("img");
        if (!image) return;

        let rotY = 0, rotX = 0;
        let velY = 0, velX = 0;
        let lastX = 0, lastY = 0;
        let dragging = false;
        let moved = 0;
        let squashX = 1, squashY = 1;
        function spin(power) {
            velY = power || 38;
        }

        function animate(time) {
            if (dragging) {
                velY *= 0.85;
            } else {
                const target = Math.round(rotY / 360) * 360;
                velY += (target - rotY) * 0.03;
                velY *= 0.94;
                rotY += velY;

                velX += (0 - rotX) * 0.08;
                velX *= 0.85;
                rotX += velX;
            }
            const speed = Math.abs(velY);
            squashY += ((1 + Math.min(speed * 0.012, 0.18)) - squashY) * 0.25;
            squashX += ((1 - Math.min(speed * 0.010, 0.14)) - squashX) * 0.25;

            const bob = Math.sin(time / 1000 * 1.6) * 8;

            image.style.transform =
                "translateY(" + bob + "px) scale(" + squashX + ", " + squashY + ") " +
                "rotateY(" + rotY + "deg) rotateX(" + rotX + "deg)";

            character.style.setProperty("--glow", Math.min(speed / 25, 1));
            character.style.setProperty("--sh", (1 - bob / 60).toFixed(3));

            requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);

        character.addEventListener("pointerdown", function (e) {
            dragging = true;
            moved = 0;
            velY = 0;
            velX = 0;
            lastX = e.clientX;
            lastY = e.clientY;
            character.setPointerCapture(e.pointerId);
        });

        character.addEventListener("pointermove", function (e) {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            moved += Math.abs(dx) + Math.abs(dy);

            velY = dx * 0.8;
            rotY += dx * 0.8;

            velX = -dy * 0.3;
            rotX -= dy * 0.3;
            rotX = Math.max(-20, Math.min(20, rotX));

            lastX = e.clientX;
            lastY = e.clientY;
        });

        function stopDragging() {
            if (dragging && moved < 6) spin(38);
            dragging = false;
        }
        character.addEventListener("pointerup", stopDragging);
        character.addEventListener("pointercancel", function () { dragging = false; });
        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        spin(42);
                        observer.unobserve(character);
                    }
                });
            }, { threshold: 0.4 });
            observer.observe(character);
        }
        setInterval(function () {
            if (!dragging && Math.abs(velY) < 0.5) spin(34);
        }, 6000 + Math.random() * 2000);
    });

    const hero = document.querySelector(".hero");
    if (hero) {
        hero.addEventListener("mousemove", function (e) {
            const rect = hero.getBoundingClientRect();
            hero.style.setProperty("--mouse-x", (e.clientX - rect.left) + "px");
            hero.style.setProperty("--mouse-y", (e.clientY - rect.top) + "px");
        });
        hero.addEventListener("mouseleave", function () {
            hero.style.setProperty("--mouse-x", "50%");
            hero.style.setProperty("--mouse-y", "50%");
        });
    }

    const sections = document.querySelectorAll("#home, #about, #contact");
    const navLinks = document.querySelectorAll(".navbar-links");

    function setActiveLink(id) {
        navLinks.forEach(function (link) {
            link.classList.toggle("active", link.getAttribute("href") === "#" + id);
        });
    }

    function updateActiveLink() {
        let current = "home";
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= 150) current = section.id;
        });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5) {
            current = "contact";
        }
        setActiveLink(current);
    }

    if (sections.length && navLinks.length) {
        window.addEventListener("scroll", updateActiveLink);
        window.addEventListener("load", updateActiveLink);
    }
})();