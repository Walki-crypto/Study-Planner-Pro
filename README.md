# 📚 StudyPlanner Pro — Generador de Horarios de Estudio

**StudyPlanner Pro** es una aplicación web intuitiva y visualmente atractiva diseñada para ayudar a estudiantes a organizar su tiempo de manera óptima. Utiliza un algoritmo inteligente de asignación para distribuir sesiones de estudio basadas en la prioridad de los cursos, la disponibilidad horaria y las preferencias personales, evitando cualquier conflicto.

![StudyPlanner Pro Demo](https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&q=80&w=1200)

## ✨ Características Principales

-   **🎯 Gestión de Cursos Inteligente:** Agrega tus cursos, define las horas semanales necesarias y asigna niveles de prioridad (Alta, Media, Baja).
-   **⚙️ Algoritmo de Programación Personalizado:** Sistema basado en backtracking/greedy que genera horarios automáticos respetando:
    -   Bloques de tiempo disponibles (inicio y fin del día).
    -   Duración de bloques de estudio y descansos.
    -   Distribución balanceada, compacta o por prioridad.
    -   Limitación de bloques consecutivos para evitar el agotamiento.
-   **🚫 Bloques No Disponibles:** Configura horarios fijos (clases, trabajo, deporte) donde el algoritmo no asignará sesiones de estudio.
-   **🖱️ Interfaz Drag & Drop:** Ajusta tu horario manualmente arrastrando los bloques, con validación visual inmediata de conflictos.
-   **📥 Exportación Profesional:**
    -   **PDF:** Genera un documento elegante y listo para imprimir.
    -   **iCal (.ics):** Exporta tus sesiones a Google Calendar, Outlook o Apple Calendar con recordatorios automáticos.
-   **💾 Persistencia Local:** Tus datos se guardan automáticamente en el navegador (`localStorage`), permitiéndote retomar tu organización en cualquier momento.

## 🚀 Tecnologías Utilizadas

-   **HTML5 & CSS3:** Diseño premium con Glassmorphism, animaciones fluidas y variables CSS.
-   **JavaScript (Vanilla):** Lógica del algoritmo de programación, sistema de arrastrar y soltar, y manejo de exportaciones.
-   **Google Fonts:** Tipografía "Inter" para máxima legibilidad.

## 🛠️ Instalación y Uso Local

Este proyecto no requiere dependencias externas ni compilación.

1.  Clona el repositorio:
    ```bash
    git clone https://github.com/Walki-crypto/Study-Planner-Pro.git
    ```
2.  Navega al directorio del proyecto:
    ```bash
    cd Study-Planner-Pro
    ```
3.  Abre `index.html` en tu navegador favorito.

Alternativamente, puedes servirlo usando un servidor local (como `serve` o el plugin de Live Server en VS Code):
```bash
npx serve .
```

## 📖 Cómo funciona el Algoritmo

El sistema utiliza un algoritmo de puntuación (Scoring System) que evalúa cada celda libre en tu cuadrícula semanal. Asigna puntos basados en:
1.  **Prioridad del Curso:** Los cursos de prioridad alta se intentan colocar en los mejores horarios disponibles.
2.  **Preferencia Horaria:** Opción para priorizar sesiones matutinas o vespertinas.
3.  **Variedad:** El sistema intenta evitar estudiar el mismo curso dos veces el mismo día a menos que sea necesario por la carga horaria.
4.  **Agrupamiento:** Dependiendo de la preferencia de distribución, el algoritmo compactará las sesiones o las distribuirá equitativamente durante la semana.

---

Desarrollado con ❤️ para mejorar la productividad estudiantil.
