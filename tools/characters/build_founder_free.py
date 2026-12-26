"""Old entry point, kept so earlier notes still resolve.

The founders are now built by build_founder.py:

    python build_founder.py <founder1|founder2|founder3> <output.glb>
"""
import sys

import build_founder

if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("-")]
    print(build_founder.build(args[0], args[1]))
