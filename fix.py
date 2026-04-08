# -*- coding: utf-8 -*-
with open('components/dashboard/CatSprite.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

text = text.replace('Â¿cÃ³mo estÃ¡s?', '¿cómo estás?')
text = text.replace('Â¿Que por quÃ© hay un gato aquÃ?', '¿Que por qué hay un gato aquí?')
text = text.replace('Â¿No sabes que a las mascotas nos gusta acompaÃ±ar a nuestro dueÃ±o', '¿No sabes que a las mascotas nos gusta acompañar a nuestro dueño')
text = text.replace('Estoy aquÃ para ayudarte', 'Estoy aquí para ayudarte')
text = text.replace('Â¿EstÃ¡s preparado para tu primer log? *purr*', '¿Estás preparado para tu primer log? *purr*')
text = text.replace('\"¿Estás preparado para tu primer log? *purr*\",', '\"¿Estás preparado para tu primer log? *purr*\",\n  \"¡Pulsa en el botón + para registrar!\"')

with open('components/dashboard/CatSprite.tsx', 'w', encoding='utf-8') as f:
    f.write(text)