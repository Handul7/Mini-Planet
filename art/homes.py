"""Six homes, one for each companion, and a plain cottage for the editor."""
import runpy, os
HERE = os.path.dirname(os.path.abspath(__file__))
for name in ('rodi', 'jarvis', 'yul', 'ludwig', 'anne', 'argos', 'cottage'): runpy.run_path(os.path.join(HERE, 'homes', name + '.py'))
