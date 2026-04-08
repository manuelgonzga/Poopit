import re
import codecs

with open('components/dashboard/CatSprite.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# Replace the entire array
pattern = r'const PIP_INTRO = \[.*?\];'
new_array = """const PIP_INTRO = [
  "Meoww! Soy Pip... ¿cómo estás?",
  "¿Que por qué hay un gato aquí?",
  "¿No sabes que a las mascotas nos gusta acompañar a nuestro dueño en sus momentos de... ya sabes?",
  "Estoy aquí para ayudarte y controlar los registros contigo.",
  "¿Estás preparado para tu primer log? *purr*",
  "¡Pulsa en el botón + para registrar!"
];"""

text = re.sub(pattern, new_array, text, flags=re.DOTALL)

with open('components/dashboard/CatSprite.tsx', 'w', encoding='utf-8') as f:
    f.write(text)