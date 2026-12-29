# Sunset Bay

**[Jugar en el navegador](https://rafaelalvizo.github.io/pixel-ow/)**

Juego de acción en tercera persona para un jugador. Recorre una ciudad costera de vóxeles, construye defensas y recupera la red de comunicaciones de seis distritos.

[![Avenida de Bahía Sur al atardecer](docs/sunset-bay.png)](https://rafaelalvizo.github.io/pixel-ow/)

## Primera partida

1. Haz clic en la escena para controlar la cámara. Avanza por la avenida hacia el rombo amarillo.
2. Acércate a una caja azul y pulsa **E** para recoger munición, créditos y piezas. También puedes abrirla de un disparo.
3. Activa el nodo con **E**. Apunta al sensor rojo de los drones. El escudo se recupera tras unos segundos sin recibir daño.
4. Pulsa **B**, elige la torreta con **3** y haz clic para colocarla. Vuelve a pulsar **B** para recuperar tu arma.
5. Usa **Tab** para mejorar el equipo. La escopeta se desbloquea en el nivel 2.

Al recuperar el último nodo puedes seguir explorando y defender otros sectores mediante contratos. Para correr una contrarreloj, entra en un auto estacionado y pulsa **Q**. El circuito tiene 12 puertas y un límite de 90 segundos. El mapa también muestra seis fichas solares para coleccionar.

## Controles

| Acción | Tecla o botón |
| --- | --- |
| Moverse o conducir | W A S D |
| Mirar | Ratón o flechas |
| Disparar y apuntar | Clic izquierdo y derecho |
| Cambiar de arma | 1, 2, 3 o rueda |
| Recargar | R |
| Correr o usar turbo | Mayús |
| Saltar o frenar | Espacio |
| Usar un botiquín | H |
| Recoger suministros o activar nodo | E |
| Entrar o salir del auto | F |
| Iniciar o cancelar la carrera en auto | Q |
| Construir o volver al arma | B |
| Barrera, escalera, torreta o puesto médico | 1, 2, 3, 4 en construcción |
| Girar, colocar o retirar la pieza | R, clic izquierdo, clic derecho |
| Mapa interactivo | M |
| Taller | Tab |
| Pausa, controles y ajustes | Esc o P |

En pantalla táctil, mueve la palanca izquierda, arrastra la escena para mirar y usa los botones de la derecha. Toca el minimapa para elegir un destino. Para una vista más amplia, gira el dispositivo en horizontal.

La partida se guarda en este navegador. Se conservan el progreso, las mejoras, las estructuras, la posición de los autos y el récord del circuito. Recargar la página reinicia los combates y carreras que estén en curso. El menú de ajustes permite volver a Bahía Sur, cambiar la sensibilidad, reducir la calidad gráfica y activar la música.

## Desarrollo

Requiere Node.js 22.12 o posterior y un navegador con WebGL 2. El proyecto usa Three.js, Vite y Web Audio. Los modelos, las animaciones, los efectos y la música se generan con código.

```sh
npm ci
npm run dev
```

| Comando | Función |
| --- | --- |
| `npm test` | Pruebas de colisión, progresión y guardado |
| `npm run test:play` | Recorrido automatizado por el juego con Playwright |
| `npm run build` | Genera los archivos estáticos en `dist/` |
| `npm run preview` | Sirve la compilación local |

La prueba de juego usa Chrome en Windows y Chromium de Playwright en otros sistemas. Instala Chromium con `npx playwright install chromium` o define `BROWSER_CHANNEL` para seleccionar el canal. El recorrido realiza acciones de entrada reales y usa posiciones programadas para verificar las misiones y los puntos de control.

Los cambios en `main` ejecutan las pruebas unitarias y publican la compilación en GitHub Pages mediante [el flujo de despliegue](.github/workflows/pages.yml). Las licencias de las dependencias distribuidas están en [public/notices](public/notices/).
