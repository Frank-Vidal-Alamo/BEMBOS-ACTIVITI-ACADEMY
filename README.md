# Bembos v4.0

Prototipo académico del curso Interacción Hombre-Máquina. Usa React, Vite, Tailwind CSS y JavaScript. El carrito móvil permite editar una configuración en un panel inferior y conserva el configurador completo. El asistente procesa órdenes de voz y texto mediante reglas locales y pide confirmación antes de añadir un pedido.

## Ejecutar y verificar

Ejecuta estos comandos desde la raíz del proyecto con Node.js y npm.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
.\node_modules\.bin\playwright.cmd test
npm.cmd run build
npm.cmd run preview
```

La suite de interfaz necesita Chromium de Playwright. En un entorno nuevo, `npx.cmd playwright install chromium` instala ese navegador. La compilación genera `dist/`. Consulta el procedimiento de publicación estática y los casos de prueba en la [guía de entrega](docs/validacion-fase-04.md).

## Demostración

- En móvil, abre **Carrito → Edición rápida** para cambiar un tamaño, ver el importe y guardar. **Edición completa** ofrece la ruta convencional.
- Para **T4**, en **Las Gardenias**, la Papa Grande del **Combo A lo pobre Black** está agotada. Elige Papa Mediana o cambia a **La Fontana** para conservar Papa Grande.
- Para **T5**, en La Fontana, compara las dos rutas con el **Combo A lo pobre Black** y el **Combo Queso Tocino Black**. Empieza con hamburguesa mediana, Papa Grande, Inca Kola Zero personal, una unidad y sin extras. Cambia únicamente a Papa Mediana.
- En **Asistente**, escribe o dicta «Quiero dos combos A lo pobre con hamburguesas medianas, papas grandes e Inca Kola Zero en ambos». En La Fontana, revisa el resumen y usa «Confirma». `Alt+A` abre Accesibilidad en escritorio.

Usa datos ficticios. La disponibilidad, los pedidos, el mapa de entrega y los pagos son demostrativos. El historial y las preferencias se guardan en el navegador. El checkout no crea cobros ni conserva datos de tarjeta.

La voz requiere un navegador compatible y permiso explícito de micrófono. En un entorno publicado, usa HTTPS. La interpretación del texto ocurre en la app y el reconocimiento de voz puede usar el servicio del navegador. La entrada escrita está disponible como alternativa. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
