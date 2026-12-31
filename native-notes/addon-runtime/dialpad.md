# Field dial • Windows 1.26.71.1 x64

Read-only PE, preferred VA base 0x140000000. SHA256 8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD. REA inspect-pe-resources ev_65ee380ecf2598b6d80ffec80ac5cd108ab164d1ddac4ac879e98c8c812923eb for identity. Capstone on file bytes with exception directory function ranges for the following checks.

## HUD target

At 1414819c5 in 14147f850 the value 0x82 is written to [rbp+4900h]. 1414819d8 references button.build_or_interact at 1508438c4, then passes that local's address with the string to 1414e4800. 141481a03 uses the same name on the alternative path. This is evidence for a named input entry. It does not establish that synthesizing that target in a HUD mapping invokes item use. The keys control lit its indicator without a form. See [holdtag](holdtag.md) for the numbered slot family.

## Item and form

1456efb30 assembles ItemComponentUseEvent (1456efb9e reads from 15083242f, overlapping UseEvent at offset 13), itemStack at 1456efe82 and source at 1456f01c6. Separately, 14b898fc0 constructs ActionFormData via overlapping ActionFo and FormData at 14b899011 and 14b899022, then button from 150893e67 at 14b899cdf. These names identify two API surfaces. The add-on explicitly connects them, deferring show via system.run. No conclusion about every possible HUD binding follows from these strings.

## Surface sample

14cca3606 and 14cca3617 materialize getTopmo and ostBlock at [rbp+1500h] and [rbp+1507h]. Follow 14cca38c2 to table 150738320, whose +8 entry points to 14ccfaf70. This locates the getTopmostBlock binding. The resulting tile codes, fluid behavior and pan coordinates come from the [live trace](../../trials/addon-runtime/results/dialpad.json). Scanning and painting the text are implemented by the pack. The trace does not expose a native map texture.
