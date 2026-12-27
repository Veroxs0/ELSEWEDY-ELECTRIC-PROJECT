import unittest
from src.agentic_system.knowledge.Retrival.pdf_extractor import normalize_page_text, detect_tables_from_layout
from src.agentic_system.knowledge.Retrival.classifier import classify_content_type
from src.agentic_system.knowledge.Retrival.chunker import detect_equation_signals


class DocumentProcessingTests(unittest.TestCase):
    def test_normalization_preserves_math_and_expands_ligatures(self):
        self.assertEqual(normalize_page_text("Eﬃciency  \n\n\n\nΦ = 2 Ω\x01"), "Efficiency\n\nΦ = 2 Ω")

    def test_empty_layout_has_no_tables(self):
        self.assertEqual(detect_tables_from_layout("", 1), [])

    def test_table_classification(self):
        self.assertEqual(classify_content_type("Rated voltage 33 kV", False, True), "technical_specification")

    def test_equation_detection(self):
        self.assertEqual(detect_equation_signals("A transformer winding carries current."), (False, False))
        self.assertTrue(detect_equation_signals("V = I * R")[0])


if __name__ == "__main__":
    unittest.main()
