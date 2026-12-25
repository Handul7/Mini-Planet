"""The six companions and the visitor, after the portraits and the world book."""
import runpy, os
HERE = os.path.dirname(os.path.abspath(__file__))
for name in ('rodi', 'jarvis', 'yul', 'ludwig', 'anne', 'argos', 'visitor'): runpy.run_path(os.path.join(HERE, 'people', name + '.py'))
