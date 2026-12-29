# Cheetah Express (猎豹驿站) — Entorno de Trabajo de Presentación HTML

Workspace en el Escritorio para desarrollar la presentación HTML dinámica e interactiva de **快递驿站取件数据采集系统（Cheetah Express / CheetahDesk）**, 100% alineada con el **Libro de Tareas del Profesor (`任务书`)** y el estilo oficial del sistema (**深钴蓝 `#183677` + 猎豹金 `#FFC12F`**).

## Estructura de carpetas

```text
CheetahExpress-Presentacion/
├── README.md                                                    # Esta guía
├── docs/                                                        # Documentación oficial y planes
│   ├── 00_教师任务书_提取自数据采集与存储任务书（2026）.pdf         # ★ Documento maestro del profesor (rúbrica)
│   ├── 猎豹驿站_HTML演示方案.md                                 # ★ Plan oficial en chino (para tu novia)
│   ├── design-system.md                                         # Especificación visual y reglas Anti-IA
│   ├── README.md                                                # Manual oficial de CheetahDesk
│   ├── 设计说明.md                                               # Arquitectura, hardware, BD y analítica
│   ├── 测试记录.md                                               # 66/66 pruebas automatizadas +联调
│   ├── schema.sql                                               # Esquema MySQL 8.0 (8 tablas InnoDB)
│   ├── 正式版_先读我.txt / Demo_先读我.txt                       # Guías rápidas de entrega
│   └── 快递驿站课设-需求交接.md                                   # Historial de requisitos iniciales
└── presentation/                                                # Carpeta entregable (100% offline)
    ├── index.html                                               # (Próximo paso) Presentación interactiva 6–7 págs.
    ├── css/                                                     # Design tokens y layouts suizos
    ├── js/                                                      # Navegación, simulador en vivo, lightbox y notas
    └── assets/
        ├── brand/                                               # cheetah-logo.svg, 蓝金色卡, station.svg, Cheetah-Login.mp4
        ├── screenshots/                                         # 47 capturas HD oficiales (evidence/)
        ├── icons/                                               # 54 íconos Lucide del sistema original
        └── reference/                                           # parcel-flow.html, station-insights.html (ADN visual)
```

## Reglas clave del documento maestro (`00_教师任务书`)
1. **Título oficial:** `快递驿站取件数据采集系统` (equipo de 2 personas, 40 horas lectivas / 10 clases).
2. **Hardware exigido:** Escáner USB-HID + lector `ACS ACR122U-A9` vía PC/SC (+ extensión real a `135K-UL`).
3. **6 tipos de interfaces obligatorias** (todas cubiertas por los **9 módulos** reales de CheetahDesk).
4. **Reglas obligatorias de datos y transacciones:** Código único ligado al estante, modificación de estado y registro en `pickup_records` dentro de la **misma transacción**, bloqueo de doble retiro, filtro de rezagados por lote/hora, conteo y tiempo promedio de atención.
5. **Privacidad obligatoria (`合规脱敏`):** Solo tarjetas de demostración y datos anonimizados; prohibido recopilar cédula/ID, rostro o pagos.
6. **Criterio sobre herramientas IA:** Todo lo asistido debe estar verificado por el estudiante y ser **100% explicable en la sustentación** (por eso cero jerga que no domine y estética 100% fiel a su propio proyecto).

## Cómo previsualizar cuando esté lista
- **Directo (offline):** Doble clic en `presentation/index.html`.
- **Servidor local (opcional):**
  ```powershell
  cd presentation
  python -m http.server 8080
  ```
